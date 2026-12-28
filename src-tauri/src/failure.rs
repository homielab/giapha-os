use serde::Serialize;

/// Why a command failed, as the web side receives it (`connectors/local/shellDriver.ts`).
#[derive(Debug, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Failure {
  /// SQLite refused a statement; `message` is SQLite's own text.
  Sql { message: String },
  /// A statement of a batch changed another number of rows than it had to.
  Changes { index: usize, expected: u64, actual: u64 },
  /// No such file.
  NotFound,
  /// Anything else: the disk, a bad request.
  Io { message: String },
}

impl From<rusqlite::Error> for Failure {
  fn from(error: rusqlite::Error) -> Self {
    let message = match &error {
      // Without rusqlite's prefix: the web side reads SQLite's text.
      rusqlite::Error::SqliteFailure(_, Some(message)) => message.clone(),
      other => other.to_string(),
    };
    Failure::Sql { message }
  }
}

impl From<std::io::Error> for Failure {
  fn from(error: std::io::Error) -> Self {
    if error.kind() == std::io::ErrorKind::NotFound {
      Failure::NotFound
    } else {
      Failure::Io { message: error.to_string() }
    }
  }
}

pub fn bad_request(message: impl Into<String>) -> Failure {
  Failure::Io { message: message.into() }
}
