use crate::adb::Engine;
use qrcode::{Color, QrCode};
use serde::Serialize;
use std::time::{Duration, Instant};

pub const LIFETIME: Duration = Duration::from_secs(60);

pub struct Challenge {
    service: String,
    secret: String,
    expires: Instant,
}

#[derive(Serialize)]
pub struct QrImage {
    width: usize,
    modules: Vec<bool>,
    seconds: u64,
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}

impl Challenge {
    pub fn create() -> Result<(Self, QrImage), String> {
        let mut random = [0u8; 17];
        getrandom::fill(&mut random).map_err(|_| "qr")?;
        let service = format!("studio-{}", hex(&random[..5]));
        let secret = hex(&random[5..]);
        let payload = format!("WIFI:T:ADB;S:{service};P:{secret};;");
        let code = QrCode::new(payload.as_bytes()).map_err(|_| "qr")?;
        let image = QrImage {
            width: code.width(),
            modules: code
                .into_colors()
                .into_iter()
                .map(|color| color == Color::Dark)
                .collect(),
            seconds: LIFETIME.as_secs(),
        };
        Ok((
            Self {
                service,
                secret,
                expires: Instant::now() + LIFETIME,
            },
            image,
        ))
    }

    pub fn expired(&self) -> bool {
        Instant::now() >= self.expires
    }

    pub fn find(&self, engine: &Engine) -> Result<Option<String>, String> {
        Ok(engine
            .services("_adb-tls-pairing._tcp")?
            .into_iter()
            .find_map(|(name, address)| (name == self.service).then_some(address)))
    }

    pub fn same(&self, other: &Self) -> bool {
        self.service == other.service
    }

    pub fn pair(self, engine: &Engine, address: &str) -> Result<String, String> {
        if self.expired() {
            return Err("qr-expired".into());
        }
        let output = engine.adb(&["pair", address], Some(&self.secret))?;
        crate::adb::pairing_result(&output)
            .map(str::to_owned)
            .ok_or_else(|| "pair".into())
    }
}

impl Clone for Challenge {
    fn clone(&self) -> Self {
        Self {
            service: self.service.clone(),
            secret: self.secret.clone(),
            expires: self.expires,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generates_distinct_android_service_names_and_secrets() {
        let (first, image) = Challenge::create().unwrap();
        let (second, _) = Challenge::create().unwrap();
        assert!(first.service.starts_with("studio-"));
        assert_eq!(first.service.len(), 17);
        assert_ne!(first.service, second.service);
        assert_ne!(first.secret, second.secret);
        assert_eq!(image.modules.len(), image.width * image.width);
        assert!(!first.expired());
    }
}
