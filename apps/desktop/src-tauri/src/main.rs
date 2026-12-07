// Copyright (c) 2026 Muhammet Ali Kıtır (Zift Studio)
// SPDX-License-Identifier: Apache-2.0

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod adb;
mod files;
mod pairing;
mod store;

use adb::{Device, Engine};
use rusqlite::Connection;
use serde::Serialize;
use std::{
    collections::HashMap,
    process::{Child, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
    thread,
    time::{Duration, Instant},
};
use tauri::{Emitter, Manager, State};
use tauri_plugin_dialog::DialogExt;

type Sessions = Arc<Mutex<HashMap<String, Child>>>;

struct Desktop {
    engine: Engine,
    sessions: Sessions,
    db: Mutex<Connection>,
    qr: Arc<Mutex<Option<pairing::Challenge>>>,
    captures: std::path::PathBuf,
    dropped: Mutex<Vec<std::path::PathBuf>>,
    transfer: Arc<Mutex<Option<Arc<AtomicBool>>>>,
}

#[derive(Serialize)]
struct Snapshot {
    devices: Vec<Device>,
    sessions: Vec<String>,
    saved: Vec<store::SavedDevice>,
}

#[tauri::command]
async fn snapshot(state: State<'_, Desktop>) -> Result<Snapshot, String> {
    let engine = state.engine.clone();
    let devices = tauri::async_runtime::spawn_blocking(move || engine.devices())
        .await
        .map_err(|_| "adb")??;
    let sessions = state
        .sessions
        .lock()
        .map_err(|_| "session")?
        .keys()
        .cloned()
        .collect();
    let db = state.db.lock().map_err(|_| "storage")?;
    let saved = store::list(&db).map_err(|_| "storage")?;
    Ok(Snapshot {
        devices,
        sessions,
        saved,
    })
}

#[derive(serde::Deserialize)]
struct MirrorOptions {
    profile: String,
    audio: bool,
    hid: bool,
    top: bool,
    fullscreen: bool,
    record: bool,
}

#[tauri::command]
async fn mirror(
    state: State<'_, Desktop>,
    serial: String,
    options: MirrorOptions,
) -> Result<Option<String>, String> {
    let MirrorOptions {
        profile,
        audio,
        hid,
        top,
        fullscreen,
        record,
    } = options;
    let engine = state.engine.clone();
    let selected = serial.clone();
    let device = tauri::async_runtime::spawn_blocking(move || engine.authorized(&selected))
        .await
        .map_err(|_| "adb")??;
    let (size, fps, bitrate) = match profile.as_str() {
        "economy" => ("854", "30", "2M"),
        "performance" => ("1280", "60", "4M"),
        "balanced" => ("1920", "60", "8M"),
        "high" => ("2560", "60", "16M"),
        "ultra" => ("3840", "120", "32M"),
        _ => return Err("profile".into()),
    };

    let mut sessions = state.sessions.lock().map_err(|_| "session")?;
    if sessions.contains_key(&serial) {
        return Err("session".into());
    }
    let adb = state
        .engine
        .0
        .join(if cfg!(windows) { "adb.exe" } else { "adb" });
    let mut command = state.engine.command("scrcpy")?;
    command
        .env("ADB", adb)
        .env("SCRCPY_SERVER_PATH", state.engine.0.join("scrcpy-server"))
        .args([
            "--serial",
            &serial,
            "--window-title",
            "Z-CONNECT",
            "--max-size",
            size,
            "--max-fps",
            fps,
            "--video-bit-rate",
            bitrate,
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    for (enabled, option) in [
        (hid, "--keyboard=uhid"),
        (!audio, "--no-audio"),
        (top, "--always-on-top"),
        (fullscreen, "--fullscreen"),
    ] {
        if enabled {
            command.arg(option);
        }
    }
    let recording = if record {
        let path = capture_path(&state, "mkv")?;
        command.arg("--record").arg(&path);
        Some(path.to_string_lossy().into_owned())
    } else {
        None
    };
    let db = state.db.lock().map_err(|_| "storage")?;
    let child = command.spawn().map_err(|_| "engine")?;
    if store::seen(&db, &serial, &device.model).is_err() {
        terminate(child);
        return Err("storage".into());
    }
    sessions.insert(serial, child);
    Ok(recording)
}

fn capture_path(state: &Desktop, extension: &str) -> Result<std::path::PathBuf, String> {
    let captures = state.captures.clone();
    std::fs::create_dir_all(&captures).map_err(|_| "capture")?;
    let epoch = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|_| "capture")?
        .as_nanos();
    Ok(captures.join(format!("Z-CONNECT-{epoch}.{extension}")))
}

#[tauri::command]
async fn screenshot(state: State<'_, Desktop>, serial: String) -> Result<String, String> {
    let path = capture_path(&state, "png")?;
    let engine = state.engine.clone();
    tauri::async_runtime::spawn_blocking(move || {
        engine.screenshot(&serial, &path)?;
        Ok(path.to_string_lossy().into_owned())
    })
    .await
    .map_err(|_| "capture")?
}

#[cfg(windows)]
fn request_close(child: &Child) {
    use windows_sys::Win32::{
        Foundation::{HWND, LPARAM},
        UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, PostMessageW, WM_CLOSE},
    };
    unsafe extern "system" fn notify(window: HWND, pid: LPARAM) -> windows_sys::core::BOOL {
        let mut owner = 0;
        unsafe {
            GetWindowThreadProcessId(window, &mut owner);
            if owner == pid as u32 {
                PostMessageW(window, WM_CLOSE, 0, 0);
            }
        }
        1
    }
    unsafe {
        EnumWindows(Some(notify), child.id() as LPARAM);
    }
}

#[cfg(unix)]
fn request_close(child: &Child) {
    unsafe {
        libc::kill(child.id() as libc::pid_t, libc::SIGINT);
    }
}

fn terminate(mut child: Child) {
    if !matches!(child.try_wait(), Ok(None)) {
        return;
    }
    request_close(&child);
    let deadline = Instant::now() + Duration::from_secs(2);
    while Instant::now() < deadline {
        if matches!(child.try_wait(), Ok(Some(_))) {
            return;
        }
        thread::sleep(Duration::from_millis(35));
    }
    let _ = child.kill();
    let _ = child.wait();
}

#[tauri::command]
async fn stop(state: State<'_, Desktop>, serial: String) -> Result<(), String> {
    let sessions = Arc::clone(&state.sessions);
    tauri::async_runtime::spawn_blocking(move || {
        let mut sessions = sessions.lock().map_err(|_| "session")?;
        if let Some(child) = sessions.remove(&serial) {
            terminate(child);
        }
        Ok(())
    })
    .await
    .map_err(|_| "session")?
}

#[tauri::command]
async fn wireless(
    state: State<'_, Desktop>,
    address: String,
    code: Option<String>,
) -> Result<(), String> {
    let address = adb::endpoint(&address)?.to_string();
    if code
        .as_ref()
        .is_some_and(|c| c.len() != 6 || !c.bytes().all(|b| b.is_ascii_digit()))
    {
        return Err("code".into());
    }
    let engine = state.engine.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let (verb, success) = match code {
            Some(_) => ("pair", "Successfully paired to "),
            None => ("connect", "connected to "),
        };
        let output = engine.adb(&[verb, &address], code.as_deref())?;
        if (verb == "pair" && adb::pairing_result(&output).is_some())
            || output.lines().any(|line| {
                line.starts_with(success)
                    || (verb == "connect" && line.starts_with("already connected to "))
            })
        {
            Ok(())
        } else {
            Err(verb.into())
        }
    })
    .await
    .map_err(|_| "adb")?
}

#[tauri::command]
async fn discover(state: State<'_, Desktop>) -> Result<Vec<(String, String)>, String> {
    let engine = state.engine.clone();
    tauri::async_runtime::spawn_blocking(move || engine.services("_adb-tls-connect._tcp"))
        .await
        .map_err(|_| "adb")?
}

#[tauri::command]
fn create_qr(state: State<'_, Desktop>) -> Result<pairing::QrImage, String> {
    let (challenge, image) = pairing::Challenge::create()?;
    *state.qr.lock().map_err(|_| "qr")? = Some(challenge);
    Ok(image)
}

#[tauri::command]
fn cancel_qr(state: State<'_, Desktop>) -> Result<(), String> {
    state.qr.lock().map_err(|_| "qr")?.take();
    Ok(())
}

#[tauri::command]
async fn poll_qr(state: State<'_, Desktop>) -> Result<Option<String>, String> {
    let engine = state.engine.clone();
    let pending = Arc::clone(&state.qr);
    tauri::async_runtime::spawn_blocking(move || {
        let challenge = pending
            .lock()
            .map_err(|_| "qr")?
            .clone()
            .ok_or("qr-expired")?;
        let address = if challenge.expired() {
            None
        } else {
            challenge.find(&engine)?
        };
        let mut current = pending.lock().map_err(|_| "qr")?;
        let same = current
            .as_ref()
            .is_some_and(|active| active.same(&challenge));
        if !same {
            return Err("qr-expired".into());
        }
        if challenge.expired() {
            current.take();
            return Err("qr-expired".into());
        }
        if let Some(address) = address {
            current.take();
            drop(current);
            return challenge.pair(&engine, &address).map(Some);
        }
        Ok(None)
    })
    .await
    .map_err(|_| "qr")?
}

#[tauri::command]
fn edit_device(
    state: State<'_, Desktop>,
    serial: String,
    name: String,
    favorite: bool,
) -> Result<(), String> {
    let name = name.trim();
    if !adb::valid_serial(&serial) || name.is_empty() || name.chars().count() > 80 {
        return Err("name".into());
    }
    let db = state.db.lock().map_err(|_| "storage")?;
    store::edit(&db, &serial, name, favorite).map_err(|_| "storage")?;
    Ok(())
}

#[tauri::command]
fn forget_device(state: State<'_, Desktop>, serial: String) -> Result<(), String> {
    state
        .db
        .lock()
        .map_err(|_| "storage")?
        .execute("DELETE FROM devices WHERE serial=?1", [&serial])
        .map_err(|_| "storage")?;
    Ok(())
}

#[tauri::command]
fn dropped_files(state: State<'_, Desktop>) -> Result<Vec<String>, String> {
    let paths = state.dropped.lock().map_err(|_| "transfer")?;
    Ok(paths.iter().filter_map(|path| files::label(path)).collect())
}

#[tauri::command]
async fn list_files(
    state: State<'_, Desktop>,
    serial: String,
    directory: String,
) -> Result<Vec<files::Entry>, String> {
    let engine = state.engine.clone();
    tauri::async_runtime::spawn_blocking(move || files::list(&engine, &serial, &directory))
        .await
        .map_err(|_| "transfer")?
}

#[tauri::command]
async fn list_volumes(state: State<'_, Desktop>, serial: String) -> Result<Vec<String>, String> {
    let engine = state.engine.clone();
    tauri::async_runtime::spawn_blocking(move || files::volumes(&engine, &serial))
        .await
        .map_err(|_| "transfer")?
}

#[tauri::command]
async fn pick_uploads(
    app: tauri::AppHandle,
    state: State<'_, Desktop>,
    folders: bool,
) -> Result<Option<Vec<String>>, String> {
    let selection = tauri::async_runtime::spawn_blocking(move || {
        let picker = app.dialog().file();
        if folders {
            picker.blocking_pick_folders()
        } else {
            picker.blocking_pick_files()
        }
    })
    .await
    .map_err(|_| "transfer")?;
    let Some(selection) = selection else {
        return Ok(None);
    };
    let selected = selection
        .into_iter()
        .filter_map(|path| path.into_path().ok())
        .collect::<Vec<_>>();
    let paths = files::dropped(&selected);
    if paths.len() != selected.len() || paths.is_empty() {
        return Err("transfer-path".into());
    }
    let labels = paths.iter().filter_map(|path| files::label(path)).collect();
    *state.dropped.lock().map_err(|_| "transfer")? = paths;
    Ok(Some(labels))
}

#[tauri::command]
fn cancel_transfer(state: State<'_, Desktop>) -> Result<(), String> {
    if let Some(token) = state.transfer.lock().map_err(|_| "transfer")?.as_ref() {
        token.store(true, Ordering::Relaxed);
    }
    Ok(())
}

#[tauri::command]
async fn transfer_file(
    app: tauri::AppHandle,
    state: State<'_, Desktop>,
    serial: String,
    directory: String,
    entries: Option<Vec<String>>,
) -> Result<Option<String>, String> {
    let paths = state.dropped.lock().map_err(|_| "transfer")?.clone();
    if entries.as_ref().map_or(paths.is_empty(), |items| {
        items.is_empty() || items.len() > 100
    }) {
        return Err("transfer".into());
    }
    let engine = state.engine.clone();
    let transfer = Arc::clone(&state.transfer);
    let token = Arc::new(AtomicBool::new(false));
    {
        let mut active = transfer.lock().map_err(|_| "transfer")?;
        if active.is_some() {
            return Err("transfer".into());
        }
        *active = Some(Arc::clone(&token));
    }
    let result = tauri::async_runtime::spawn_blocking(move || match entries {
        Some(entries) => {
            let Some(target) = app.dialog().file().blocking_pick_folder() else {
                return Ok(None);
            };
            let target = target.into_path().map_err(|_| "transfer-path")?;
            files::pull(&engine, &serial, &directory, &entries, &target, &token).map(Some)
        }
        None => files::push(&engine, &serial, &directory, &paths, &token).map(Some),
    })
    .await;
    transfer.lock().map_err(|_| "transfer")?.take();
    result.map_err(|_| "transfer")?
}

#[tauri::command]
async fn open_brand_link(url: String) -> Result<(), &'static str> {
    let url = tauri::Url::parse(&url).map_err(|_| "link")?;
    if url.scheme() != "https" || url.host_str().is_none() || !url.username().is_empty()
        || url.password().is_some()
    {
        return Err("link");
    }

    #[cfg(target_os = "windows")]
    let mut browser = std::process::Command::new("rundll32.exe");
    #[cfg(target_os = "windows")]
    browser.arg("url.dll,FileProtocolHandler");
    #[cfg(target_os = "linux")]
    let mut browser = std::process::Command::new("xdg-open");
    #[cfg(target_os = "macos")]
    let mut browser = std::process::Command::new("open");

    tauri::async_runtime::spawn_blocking(move || browser.arg(url.as_str()).status())
        .await
        .map_err(|_| "link")?
        .map_err(|_| "link")?
        .success()
        .then_some(())
        .ok_or("link")
}

fn setup_tray(app: &tauri::App) -> tauri::Result<()> {
    let Some(icon) = app.default_window_icon() else {
        return Ok(());
    };
    let show = tauri::menu::MenuItem::with_id(app, "show", "Z-Connect", true, None::<&str>)?;
    let menu = tauri::menu::Menu::with_items(app, &[&show])?;
    tauri::tray::TrayIconBuilder::new()
        .icon(icon.clone())
        .tooltip("Z-Connect")
        .menu(&menu)
        .on_menu_event(|app, event| {
            if event.id.as_ref() == "show" {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;
    Ok(())
}

fn main() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            if let Err(error) = setup_tray(app) {
                eprintln!("Z-Connect tray: {error}");
            }
            let data = app.path().app_local_data_dir()?;
            let captures = app
                .path()
                .document_dir()
                .unwrap_or_else(|_| data.clone())
                .join("Z-CONNECT");
            std::fs::create_dir_all(&data)?;
            let mut engine = data.join("engine");
            if cfg!(debug_assertions) && !engine.join("scrcpy-server").exists() {
                engine = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("engine");
            }
            let sessions: Sessions = Default::default();
            let qr: Arc<Mutex<Option<pairing::Challenge>>> = Default::default();
            let handle = app.handle().clone();
            let monitored = Arc::clone(&sessions);
            let expiring = Arc::clone(&qr);
            thread::spawn(move || {
                let mut start = HashMap::<String, Instant>::new();
                loop {
                    thread::sleep(Duration::from_millis(300));
                    if let Ok(mut active) = expiring.lock() {
                        if active.as_ref().is_some_and(pairing::Challenge::expired) {
                            active.take();
                        }
                    }
                    let Ok(mut sessions) = monitored.lock() else {
                        break;
                    };
                    start.retain(|serial, _| sessions.contains_key(serial));
                    sessions.retain(|serial, child| {
                        let observed = start.entry(serial.clone()).or_insert_with(Instant::now);
                        match child.try_wait() {
                            Ok(Some(status)) => {
                                if !status.success() {
                                    let _ = handle.emit(
                                        "mirror-ended",
                                        (serial, observed.elapsed() >= Duration::from_secs(5)),
                                    );
                                }
                                false
                            }
                            _ => true,
                        }
                    });
                }
            });
            app.manage(Desktop {
                engine: Engine(engine),
                sessions,
                db: Mutex::new(store::open(&data.join("devices.sqlite3"))?),
                qr,
                captures,
                dropped: Default::default(),
                transfer: Default::default(),
            });
            Ok(())
        })
        .on_webview_event(|webview, event| {
            if let tauri::WebviewEvent::DragDrop(tauri::DragDropEvent::Drop { paths, .. }) = event {
                if let Ok(mut selected) = webview.state::<Desktop>().dropped.lock() {
                    *selected = files::dropped(paths);
                    let _ = webview.emit("files-dropped", ());
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            open_brand_link,
            snapshot,
            mirror,
            stop,
            screenshot,
            wireless,
            discover,
            create_qr,
            cancel_qr,
            poll_qr,
            edit_device,
            forget_device,
            dropped_files,
            list_files,
            list_volumes,
            pick_uploads,
            cancel_transfer,
            transfer_file
        ])
        .build(tauri::generate_context!())
        .expect("Z-CONNECT initialization failed");
    app.run(|handle, event| {
        if matches!(event, tauri::RunEvent::Exit) {
            let state = handle.state::<Desktop>();
            let _ = cancel_transfer(handle.state());
            if let Ok(mut sessions) = state.sessions.lock() {
                for (_, child) in sessions.drain() {
                    terminate(child);
                }
            };
        }
    });
}
