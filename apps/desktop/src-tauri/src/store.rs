use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::Path;

#[derive(Serialize)]
pub struct SavedDevice {
    serial: String,
    name: String,
    favorite: bool,
    last_seen: i64,
}

pub fn open(path: &Path) -> rusqlite::Result<Connection> {
    let db = Connection::open(path)?;
    db.execute_batch(
        "CREATE TABLE IF NOT EXISTS devices (
        serial TEXT PRIMARY KEY, name TEXT NOT NULL, favorite INTEGER NOT NULL DEFAULT 0,
        last_seen INTEGER NOT NULL DEFAULT (unixepoch())
    );",
    )?;
    Ok(db)
}

pub fn list(db: &Connection) -> rusqlite::Result<Vec<SavedDevice>> {
    let mut query = db.prepare("SELECT serial, name, favorite, last_seen FROM devices ORDER BY favorite DESC, last_seen DESC")?;
    let rows = query.query_map([], |row| {
        Ok(SavedDevice {
            serial: row.get(0)?,
            name: row.get(1)?,
            favorite: row.get(2)?,
            last_seen: row.get(3)?,
        })
    })?;
    rows.collect()
}

pub fn seen(db: &Connection, serial: &str, model: &str) -> rusqlite::Result<usize> {
    db.execute(
        "INSERT INTO devices (serial, name) VALUES (?1, ?2)
                ON CONFLICT(serial) DO UPDATE SET last_seen = unixepoch()",
        params![serial, model],
    )
}

pub fn edit(db: &Connection, serial: &str, name: &str, favorite: bool) -> rusqlite::Result<usize> {
    db.execute(
        "UPDATE devices SET name=?2, favorite=?3 WHERE serial=?1",
        params![serial, name, favorite],
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reconnection_preserves_custom_name_and_favorite() {
        let db = open(Path::new(":memory:")).unwrap();
        seen(&db, "first", "Android One").unwrap();
        seen(&db, "second", "Android Two").unwrap();
        edit(&db, "first", "My phone", true).unwrap();
        seen(&db, "first", "Android One").unwrap();
        let devices = list(&db).unwrap();
        assert_eq!(devices.len(), 2);
        assert_eq!(devices[0].serial, "first");
        assert_eq!(devices[0].name, "My phone");
        assert!(devices[0].favorite);
    }
}
