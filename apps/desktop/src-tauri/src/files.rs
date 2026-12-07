use crate::adb::Engine;
use serde::Serialize;
use std::{
    collections::HashSet,
    fs,
    path::{Path, PathBuf},
    process::Stdio,
    sync::atomic::{AtomicBool, Ordering},
    thread,
    time::{Duration, Instant},
};

pub const SHARED: &str = "/sdcard";

#[derive(Serialize)]
pub struct Entry {
    pub name: String,
    pub directory: bool,
}

fn remote_name(name: &str) -> bool {
    !name.is_empty()
        && name != "."
        && name != ".."
        && name.len() <= 255
        && !name.contains('/')
        && !name.chars().any(char::is_control)
}

fn local_name(name: &str) -> bool {
    if !remote_name(name) || name.contains('\\') {
        return false;
    }
    if cfg!(windows) {
        let stem = name
            .split('.')
            .next()
            .unwrap_or_default()
            .trim_end()
            .to_ascii_uppercase();
        if name.ends_with(['.', ' '])
            || name.contains(['<', '>', ':', '"', '|', '?', '*'])
            || matches!(
                stem.as_str(),
                "CON" | "PRN" | "AUX" | "NUL" | "CONIN$" | "CONOUT$"
            )
            || ["COM", "LPT"].iter().any(|prefix| {
                stem.strip_prefix(prefix).is_some_and(|n| {
                    matches!(
                        n,
                        "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "¹" | "²" | "³"
                    )
                })
            })
        {
            return false;
        }
    }
    true
}

fn volume_name(name: &str) -> bool {
    name.len() == 9
        && name.bytes().enumerate().all(|(i, b)| {
            if i == 4 {
                b == b'-'
            } else {
                b.is_ascii_hexdigit()
            }
        })
}

fn scope(path: &str) -> Result<(&str, &str), String> {
    if path.len() > 4096 {
        return Err("transfer-path".into());
    }
    let (root, relative) = if path == SHARED {
        (SHARED, "")
    } else if let Some(relative) = path.strip_prefix("/sdcard/") {
        (SHARED, relative)
    } else if let Some(rest) = path.strip_prefix("/storage/") {
        let (volume, relative) = rest.split_once('/').unwrap_or((rest, ""));
        if !volume_name(volume) {
            return Err("transfer-path".into());
        }
        (&path[..9 + volume.len()], relative)
    } else {
        return Err("transfer-path".into());
    };
    if (relative.is_empty() && path != root)
        || (!relative.is_empty() && !relative.split('/').all(remote_name))
    {
        return Err("transfer-path".into());
    }
    let mut parts = relative.split('/');
    if parts
        .next()
        .is_some_and(|p| p.eq_ignore_ascii_case("Android"))
        && parts
            .next()
            .is_some_and(|p| matches!(p.to_ascii_lowercase().as_str(), "data" | "obb"))
    {
        return Err("transfer-path".into());
    }
    Ok((root, relative))
}

fn child(directory: &str, name: &str) -> String {
    format!("{directory}/{name}")
}

fn quote(path: &str) -> String {
    format!("'{}'", path.replace('\'', "'\\''"))
}

fn shell(engine: &Engine, serial: &str, command: &str) -> Result<String, String> {
    engine
        .adb_utf8(&["-s", serial, "shell", "-T", command])
        .map_err(|error| {
            if error == "adb" {
                "transfer".into()
            } else {
                error
            }
        })
}

fn canonical(engine: &Engine, serial: &str, logical: &str) -> Result<String, String> {
    let (root, relative) = scope(logical)?;
    let physical_root = shell(engine, serial, &format!("realpath {}", quote(root)))?;
    let physical_root = physical_root.trim_end_matches(['\r', '\n']);
    let valid_root = if root == SHARED {
        physical_root
            .strip_prefix("/storage/emulated/")
            .is_some_and(|user| !user.is_empty() && user.bytes().all(|b| b.is_ascii_digit()))
            || physical_root == "/mnt/sdcard"
    } else {
        physical_root == root
    };
    if !valid_root {
        return Err("transfer-path".into());
    }
    if relative.is_empty() {
        return Ok(physical_root.into());
    }
    let expected = child(physical_root, relative);
    let actual = shell(engine, serial, &format!("realpath {}", quote(&expected)))?;
    if actual.trim_end_matches(['\r', '\n']) != expected {
        return Err("transfer-path".into());
    }
    Ok(expected)
}

fn find(engine: &Engine, serial: &str, directory: &str, kind: char) -> Result<Vec<String>, String> {
    let output = shell(engine, serial, &format!(
        "test -d {dir} && find {dir} -mindepth 1 -maxdepth 1 -type {kind} -print0 && printf '\\000'",
        dir = quote(directory)
    ))?;
    let body = output.strip_suffix('\0').ok_or("transfer-list-limit")?;
    if !body.is_empty() && !body.ends_with('\0') {
        return Err("transfer-list-limit".into());
    }
    let prefix = format!("{directory}/");
    Ok(body
        .split_terminator('\0')
        .filter_map(|path| path.strip_prefix(&prefix))
        .filter(|name| remote_name(name))
        .map(str::to_owned)
        .collect())
}

pub fn volumes(engine: &Engine, serial: &str) -> Result<Vec<String>, String> {
    engine.authorized(serial)?;
    let mut roots = vec![SHARED.to_owned()];
    if let Ok(names) = find(engine, serial, "/storage", 'd') {
        roots.extend(
            names
                .iter()
                .filter(|n| volume_name(n))
                .map(|n| child("/storage", n)),
        );
    }
    Ok(roots)
}

fn read_dir(engine: &Engine, serial: &str, directory: &str) -> Result<Vec<Entry>, String> {
    let physical = canonical(engine, serial, directory)?;
    let mut entries = Vec::new();
    for (directory_entry, kind) in [(true, 'd'), (false, 'f')] {
        entries.extend(
            find(engine, serial, &physical, kind)?
                .into_iter()
                .filter(|name| scope(&child(directory, name)).is_ok())
                .map(|name| Entry {
                    name,
                    directory: directory_entry,
                }),
        );
    }
    entries.sort_by_cached_key(|entry| (!entry.directory, entry.name.to_lowercase()));
    Ok(entries)
}

pub fn list(engine: &Engine, serial: &str, directory: &str) -> Result<Vec<Entry>, String> {
    engine.authorized(serial)?;
    read_dir(engine, serial, directory)
}

fn local_kind(path: &Path) -> Result<bool, String> {
    let info = path.symlink_metadata().map_err(|_| "transfer")?;
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if info.file_attributes() & 0x400 != 0 {
            return Err("transfer-path".into());
        }
    }
    if info.is_dir() {
        Ok(true)
    } else if info.is_file() {
        Ok(false)
    } else {
        Err("transfer-path".into())
    }
}

pub fn label(path: &Path) -> Option<String> {
    path.file_name()?
        .to_str()
        .filter(|name| remote_name(name))
        .map(str::to_owned)
}

pub fn dropped(paths: &[PathBuf]) -> Vec<PathBuf> {
    paths
        .iter()
        .take(100)
        .filter(|path| label(path).is_some() && local_kind(path).is_ok())
        .cloned()
        .collect()
}

fn check_cancel(cancel: &AtomicBool) -> Result<(), String> {
    if cancel.load(Ordering::Relaxed) {
        Err("transfer-cancelled".into())
    } else {
        Ok(())
    }
}

fn run(engine: &Engine, args: &[&str], stdout: Stdio, cancel: &AtomicBool) -> Result<(), String> {
    check_cancel(cancel)?;
    let mut child = engine
        .command("adb")?
        .args(args)
        .stdin(Stdio::null())
        .stdout(stdout)
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "transfer")?;
    let deadline = Instant::now() + Duration::from_secs(30 * 60);
    loop {
        match child.try_wait() {
            Ok(Some(status)) => {
                return if status.success() {
                    Ok(())
                } else {
                    Err("transfer".into())
                }
            }
            Ok(None) if !cancel.load(Ordering::Relaxed) && Instant::now() < deadline => {
                thread::sleep(Duration::from_millis(70));
            }
            _ => {
                let _ = child.kill();
                let _ = child.wait();
                check_cancel(cancel)?;
                if Instant::now() >= deadline {
                    return Err("transfer-timeout".into());
                }
                return Err("transfer".into());
            }
        }
    }
}

fn batch_name() -> Result<String, String> {
    let mut random = [0u8; 8];
    getrandom::fill(&mut random).map_err(|_| "transfer")?;
    let id: String = random.iter().map(|byte| format!("{byte:02x}")).collect();
    Ok(format!("Z-CONNECT-{id}"))
}

pub fn push(
    engine: &Engine,
    serial: &str,
    directory: &str,
    paths: &[PathBuf],
    cancel: &AtomicBool,
) -> Result<String, String> {
    engine.authorized(serial)?;
    check_cancel(cancel)?;
    let target_name = batch_name()?;
    let logical_target = child(directory, &target_name);
    let target = child(&canonical(engine, serial, directory)?, &target_name);
    let mut names = HashSet::new();
    let mut pending = Vec::new();
    for path in paths {
        let name = label(path).ok_or("transfer-path")?;
        if !names.insert(name.to_lowercase()) {
            return Err("transfer-name-conflict".into());
        }
        pending.push((path.clone(), child(&target, &name)));
    }
    shell(engine, serial, &format!("mkdir {}", quote(&target)))?;
    while let Some((source, remote)) = pending.pop() {
        check_cancel(cancel)?;
        if local_kind(&source)? {
            shell(engine, serial, &format!("mkdir {}", quote(&remote)))?;
            let mut names = HashSet::new();
            for item in fs::read_dir(&source).map_err(|_| "transfer")? {
                let path = item.map_err(|_| "transfer")?.path();
                let name = label(&path).ok_or("transfer-path")?;
                if !names.insert(name.to_lowercase()) {
                    return Err("transfer-name-conflict".into());
                }
                pending.push((path, child(&remote, &name)));
            }
        } else {
            let local = source.to_str().ok_or("transfer-path")?;
            let (parent, _) = remote.rsplit_once('/').ok_or("transfer-path")?;
            let temporary = child(parent, &format!(".{}.part", batch_name()?));
            let result = run(
                engine,
                &["-s", serial, "push", local, &temporary],
                Stdio::null(),
                cancel,
            )
            .and_then(|_| check_cancel(cancel))
            .and_then(|_| shell(engine, serial, &format!("mv {} {}", quote(&temporary), quote(&remote))));
            if let Err(error) = result {
                let _ = shell(engine, serial, &format!("rm -f {}", quote(&temporary)));
                return Err(error);
            }
        }
    }
    Ok(logical_target)
}

pub fn pull(
    engine: &Engine,
    serial: &str,
    directory: &str,
    names: &[String],
    destination: &Path,
    cancel: &AtomicBool,
) -> Result<String, String> {
    engine.authorized(serial)?;
    check_cancel(cancel)?;
    let entries = read_dir(engine, serial, directory)?;
    let mut unique = HashSet::new();
    let batch = destination.join(batch_name()?);
    let mut pending = Vec::new();
    for name in names {
        if !local_name(name) || !unique.insert(name.to_lowercase()) {
            return Err("transfer-name-conflict".into());
        }
        let entry = entries
            .iter()
            .find(|entry| entry.name == *name)
            .ok_or("transfer-path")?;
        pending.push((child(directory, name), batch.join(name), entry.directory));
    }
    fs::create_dir(&batch).map_err(|_| "transfer")?;
    while let Some((remote, local, directory_entry)) = pending.pop() {
        check_cancel(cancel)?;
        if directory_entry {
            fs::create_dir(&local).map_err(|_| "transfer-name-conflict")?;
            let mut unique = HashSet::new();
            for entry in read_dir(engine, serial, &remote)? {
                if !local_name(&entry.name) || !unique.insert(entry.name.to_lowercase()) {
                    return Err("transfer-name-conflict".into());
                }
                pending.push((
                    child(&remote, &entry.name),
                    local.join(&entry.name),
                    entry.directory,
                ));
            }
        } else {
            let physical = canonical(engine, serial, &remote)?;
            let quoted = quote(&physical);
            let expected = shell(
                engine,
                serial,
                &format!("test -f {quoted} && test -r {quoted} && stat -c %s {quoted}"),
            )?
            .trim()
            .parse::<u64>()
            .map_err(|_| "transfer")?;
            let output = fs::OpenOptions::new()
                .create_new(true)
                .write(true)
                .open(&local)
                .map_err(|error| {
                    if error.kind() == std::io::ErrorKind::AlreadyExists {
                        "transfer-name-conflict"
                    } else {
                        "transfer"
                    }
                })?;
            let command = format!("test -f {quoted} && cat {quoted}");
            let result = run(
                engine,
                &["-s", serial, "exec-out", &command],
                Stdio::from(output),
                cancel,
            )
            .and_then(|_| {
                if fs::metadata(&local).is_ok_and(|metadata| metadata.len() == expected) {
                    Ok(())
                } else {
                    Err("transfer".into())
                }
            });
            if let Err(error) = result {
                let _ = fs::remove_file(&local);
                return Err(error);
            }
        }
    }
    Ok(batch.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn restricts_paths_to_shared_storage() {
        assert!(scope("/sdcard/DCIM/Yaz albümü").is_ok());
        assert!(scope("/storage/12AB-34cd/Documents").is_ok());
        for path in [
            "/data/local/tmp",
            "/storage/emulated/0",
            "/sdcard/../data",
            "/sdcard//Download",
            "/sdcard/",
            "/sdcard/Android/data",
            "/storage/ABCD-EF01/Android/Obb/x",
        ] {
            assert!(scope(path).is_err(), "{path}");
        }
    }

    #[test]
    fn quotes_user_file_names_for_android_shell() {
        assert_eq!(
            quote("/sdcard/O'Brien $(date)"),
            "'/sdcard/O'\\''Brien $(date)'"
        );
        assert!(remote_name("2026 – Tatil fotoğrafı.jpg"));
        assert!(!remote_name("a\nb"));
    }

    #[cfg(windows)]
    #[test]
    fn rejects_names_windows_cannot_preserve() {
        for name in ["NUL.pdf", "COM¹.txt", "COM1 .txt", "a:b", "foto."] {
            assert!(!local_name(name), "{name}");
        }
        assert!(local_name("İstanbul albümü"));
    }

    #[test]
    #[ignore = "requires exactly one authorized Android device and writes disposable test files"]
    fn live_device_round_trip() {
        let project = Path::new(env!("CARGO_MANIFEST_DIR"));
        let engine = Engine(project.join("engine"));
        let devices = engine
            .devices()
            .unwrap()
            .into_iter()
            .filter(|d| d.state == "device")
            .collect::<Vec<_>>();
        assert_eq!(
            devices.len(),
            1,
            "connect exactly one authorized test device"
        );
        let serial = &devices[0].serial;
        let temp = project.join("target").join(batch_name().unwrap());
        let album = temp.join("Tatil albümü");
        let out = temp.join("received");
        fs::create_dir(&temp).unwrap();
        fs::create_dir(&album).unwrap();
        fs::create_dir(album.join("Boş klasör")).unwrap();
        fs::create_dir(&out).unwrap();
        let payload: Vec<_> = (0..=255).cycle().take(16_384).collect();
        fs::write(album.join("Örnek fotoğraf.bin"), &payload).unwrap();
        fs::write(album.join("O'Brien notu.txt"), "Z-CONNECT").unwrap();
        let cancel = AtomicBool::new(false);
        let remote = push(&engine, serial, "/sdcard/Download", &[album], &cancel).unwrap();
        let result = pull(
            &engine,
            serial,
            &remote,
            &["Tatil albümü".into()],
            &out,
            &cancel,
        );
        let cleanup = shell(&engine, serial, &format!("rm -r {}", quote(&remote)));
        let received = PathBuf::from(result.unwrap()).join("Tatil albümü");
        assert!(
            fs::read(received.join("Örnek fotoğraf.bin")).unwrap() == payload,
            "binary contents must match exactly"
        );
        assert_eq!(
            fs::read_to_string(received.join("O'Brien notu.txt")).unwrap(),
            "Z-CONNECT"
        );
        assert!(received.join("Boş klasör").is_dir());
        cleanup.unwrap();
        fs::remove_dir_all(&temp).unwrap();
    }
}
