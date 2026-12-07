use serde::Serialize;
use std::{
    io::Write,
    net::{Ipv4Addr, SocketAddr},
    path::PathBuf,
    process::{Command, Output, Stdio},
    thread,
    time::{Duration, Instant},
};

#[derive(Clone)]
pub struct Engine(pub PathBuf);

#[derive(Debug, Serialize)]
pub struct Device {
    pub serial: String,
    pub state: String,
    pub model: String,
    pub wireless: bool,
}

pub fn valid_serial(serial: &str) -> bool {
    !serial.is_empty()
        && serial.len() <= 255
        && !serial.starts_with('-')
        && serial
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._:-[]%".contains(&b))
}

pub fn endpoint(value: &str) -> Result<SocketAddr, String> {
    let address: SocketAddr = value.trim().parse().map_err(|_| "address")?;
    let local = match address.ip() {
        std::net::IpAddr::V4(ip) => {
            ip.is_private()
                || ip.is_link_local()
                || (Ipv4Addr::new(100, 64, 0, 0)..=Ipv4Addr::new(100, 127, 255, 255)).contains(&ip)
        }
        std::net::IpAddr::V6(ip) => {
            ip.octets()[0] & 0xfe == 0xfc
                || (ip.octets()[0] == 0xfe && ip.octets()[1] & 0xc0 == 0x80)
        }
    };
    if !local || address.port() == 0 {
        return Err("address".into());
    }
    Ok(address)
}

pub fn devices(text: &str) -> Vec<Device> {
    text.lines()
        .filter_map(|line| {
            let mut fields = line.split_whitespace();
            let serial = fields.next()?;
            if !valid_serial(serial) {
                return None;
            }
            let state = fields.next()?;
            if !matches!(
                state,
                "device" | "offline" | "unauthorized" | "recovery" | "sideload" | "no"
            ) {
                return None;
            }
            let model = fields
                .find_map(|field| field.strip_prefix("model:"))
                .unwrap_or(serial)
                .replace('_', " ");
            Some(Device {
                serial: serial.into(),
                state: state.into(),
                model,
                wireless: serial.contains(':') || serial.contains("._adb-tls-connect._tcp"),
            })
        })
        .collect()
}

pub fn pairing_result(output: &str) -> Option<&str> {
    output.lines().find_map(|line| {
        let line = line
            .trim()
            .trim_start_matches("Enter pairing code: ")
            .trim_start();
        let result = line.strip_prefix("Successfully paired to ")?;
        let guid = result
            .split_once("[guid=")
            .and_then(|(_, guid)| guid.strip_suffix(']'));
        Some(
            guid.filter(|value| value.starts_with("adb-") && valid_serial(value))
                .unwrap_or(""),
        )
    })
}

impl Engine {
    pub fn command(&self, binary: &str) -> Result<Command, String> {
        let binary = if cfg!(windows) {
            format!("{binary}.exe")
        } else {
            binary.into()
        };
        let path = self.0.join(binary);
        if !path.is_file() {
            return Err("engine".into());
        }
        let mut command = Command::new(path);
        command
            .current_dir(&self.0)
            .env_remove("ADB_SERVER_SOCKET")
            .env_remove("ANDROID_ADB_SERVER_ADDRESS")
            .env_remove("ANDROID_ADB_SERVER_PORT");
        if cfg!(windows) {
            #[cfg(windows)]
            {
                use std::os::windows::process::CommandExt;
                command.creation_flags(0x08000000);
            }
        }
        Ok(command)
    }

    fn output(
        &self,
        args: &[&str],
        secret: Option<&str>,
        output_limit: u64,
    ) -> Result<Output, String> {
        let mut process = self
            .command("adb")?
            .args(args)
            .stdin(if secret.is_some() {
                Stdio::piped()
            } else {
                Stdio::null()
            })
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|_| "engine")?;
        if let Some(secret) = secret {
            let sent = process
                .stdin
                .take()
                .is_some_and(|mut stdin| writeln!(stdin, "{secret}").is_ok());
            if !sent {
                let _ = process.kill();
                let _ = process.wait();
                return Err("adb".into());
            }
        }
        let stdout = process.stdout.take();
        let stderr = process.stderr.take();
        let read = move |pipe: &mut dyn std::io::Read| {
            use std::io::Read;
            let mut result = Vec::new();
            {
                let mut limited = (&mut *pipe).take(output_limit);
                let _ = limited.read_to_end(&mut result);
            }
            let _ = std::io::copy(pipe, &mut std::io::sink());
            result
        };
        let out = thread::spawn(move || stdout.map(|mut pipe| read(&mut pipe)).unwrap_or_default());
        let err = thread::spawn(move || stderr.map(|mut pipe| read(&mut pipe)).unwrap_or_default());
        let deadline = Instant::now() + Duration::from_secs(12);
        loop {
            match process.try_wait() {
                Ok(Some(status)) => {
                    return Ok(Output {
                        status,
                        stdout: out.join().unwrap_or_default(),
                        stderr: err.join().unwrap_or_default(),
                    })
                }
                Ok(None) if Instant::now() < deadline => thread::sleep(Duration::from_millis(30)),
                state => {
                    let _ = process.kill();
                    let _ = process.wait();
                    return Err(if state.is_err() { "adb" } else { "timeout" }.into());
                }
            }
        }
    }

    pub fn adb(&self, args: &[&str], secret: Option<&str>) -> Result<String, String> {
        let result = self.output(args, secret, 262_144)?;
        if result.status.success() {
            Ok(String::from_utf8_lossy(&result.stdout).into_owned())
        } else {
            Err("adb".into())
        }
    }

    pub fn adb_utf8(&self, args: &[&str]) -> Result<String, String> {
        let output = self.output(args, None, 262_144)?;
        if !output.status.success() {
            return Err("adb".into());
        }
        String::from_utf8(output.stdout).map_err(|_| "transfer-path".into())
    }

    pub fn devices(&self) -> Result<Vec<Device>, String> {
        self.command("scrcpy")?;
        if !self.0.join("scrcpy-server").is_file() {
            return Err("engine".into());
        }
        self.adb(&["devices", "-l"], None)
            .map(|text| devices(&text))
    }

    pub fn authorized(&self, serial: &str) -> Result<Device, String> {
        if !valid_serial(serial) {
            return Err("device".into());
        }
        self.devices()?
            .into_iter()
            .find(|device| device.serial == serial && device.state == "device")
            .ok_or_else(|| "device".into())
    }

    pub fn screenshot(&self, serial: &str, path: &std::path::Path) -> Result<(), String> {
        self.authorized(serial)?;
        let result = self.output(
            &["-s", serial, "exec-out", "screencap", "-p"],
            None,
            48 * 1024 * 1024,
        )?;
        let png = &result.stdout;
        if !result.status.success()
            || !png.starts_with(b"\x89PNG\r\n\x1a\n")
            || !png.ends_with(b"IEND\xaeB\x60\x82")
        {
            return Err("capture".into());
        }
        let mut file = std::fs::OpenOptions::new()
            .create_new(true)
            .write(true)
            .open(path)
            .map_err(|_| "capture")?;
        if file.write_all(png).is_err() {
            drop(file);
            let _ = std::fs::remove_file(path);
            return Err("capture".into());
        }
        Ok(())
    }

    pub fn services(&self, service: &str) -> Result<Vec<(String, String)>, String> {
        let output = self.adb(&["mdns", "services"], None)?;
        Ok(output
            .lines()
            .filter_map(|line| {
                let mut values = line.split_whitespace();
                let name = values.next()?;
                let kind = values.next()?.trim_end_matches('.');
                let address = endpoint(values.next()?).ok()?;
                (kind == service).then(|| (name.to_owned(), address.to_string()))
            })
            .collect())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_multiple_transports_and_states() {
        let list = devices("List of devices attached\r\nUSB123                 unauthorized transport_id:1\r\n192.168.0.3:5555       device model:Pixel_8 transport_id:2\r\n-flag\tdevice\n");
        assert_eq!(list.len(), 2);
        assert_eq!(list[0].state, "unauthorized");
        assert_eq!(list[1].model, "Pixel 8");
        assert!(list[1].wireless);
    }

    #[test]
    fn accepts_only_local_numeric_endpoints() {
        assert!(endpoint("192.168.1.2:37001").is_ok());
        assert!(endpoint("[fd00::1]:5555").is_ok());
        for invalid in [
            "8.8.8.8:5555",
            "localhost:5555",
            "192.168.1.1:0",
            "192.168.1.1:1;id",
        ] {
            assert!(endpoint(invalid).is_err());
        }
    }

    #[test]
    fn parses_pairing_response_from_piped_stdin() {
        assert_eq!(
            pairing_result(
                "Enter pairing code: Successfully paired to 192.168.1.3:3333 [guid=adb-X-y]\r\n"
            ),
            Some("adb-X-y")
        );
        assert_eq!(
            pairing_result("Enter pairing code: Failed: Successfully paired but no key"),
            None
        );
    }
}
