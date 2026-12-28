use std::{
  collections::HashMap,
  sync::{Mutex, MutexGuard},
};

use rusqlite::{Connection, types::Value as SqlValue, types::ValueRef};
use serde::Deserialize;
use serde_json::{Map, Value};
use tauri::State;

use crate::{
  failure::{Failure, bad_request},
  trees::Trees,
};

/// The databases of the trees opened in this run: one connection per tree, kept, so a
/// `PRAGMA` set by one command holds for the next (migrations switch foreign keys off and on).
#[derive(Default)]
pub struct Db(Mutex<HashMap<String, Connection>>);

impl Db {
  fn connections(&self) -> MutexGuard<'_, HashMap<String, Connection>> {
    self.0.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
  }

  /// Opens the file at the tree's first command, so a file that cannot be opened is an
  /// error the screen shows instead of an app that does not start.
  fn with<T>(
    &self,
    trees: &Trees,
    tree: &str,
    work: impl FnOnce(&mut Connection) -> Result<T, Failure>,
  ) -> Result<T, Failure> {
    let mut connections = self.connections();
    // Asked every time: a tree removed meanwhile is refused, not made again.
    let path = trees.database(tree)?;
    if !connections.contains_key(tree) {
      let connection = Connection::open(path)?;
      // SQLite leaves both off; the gateway counts on them (connectors/local/driver.ts).
      connection.execute_batch("PRAGMA foreign_keys = ON; PRAGMA case_sensitive_like = ON;")?;
      connections.insert(tree.to_owned(), connection);
    }
    work(connections.get_mut(tree).expect("opened above"))
  }

  /// Closes the tree's file, before it is deleted.
  pub fn close(&self, tree: &str) {
    self.connections().remove(tree);
  }
}

#[derive(Deserialize)]
pub struct Statement {
  sql: String,
  #[serde(default)]
  params: Vec<Value>,
  /// How many rows the statement must change for its batch to go through.
  changes: Option<u64>,
}

type Row = Map<String, Value>;

fn to_sql(value: &Value) -> Result<SqlValue, Failure> {
  match value {
    Value::Null => Ok(SqlValue::Null),
    Value::String(text) => Ok(SqlValue::Text(text.clone())),
    Value::Number(number) => match (number.as_i64(), number.as_f64()) {
      (Some(integer), _) => Ok(SqlValue::Integer(integer)),
      (None, Some(real)) => Ok(SqlValue::Real(real)),
      _ => Err(bad_request(format!("not a SQLite number: {number}"))),
    },
    other => Err(bad_request(format!("not a SQLite value: {other}"))),
  }
}

fn from_sql(value: ValueRef) -> Result<Value, Failure> {
  match value {
    ValueRef::Null => Ok(Value::Null),
    ValueRef::Integer(integer) => Ok(Value::from(integer)),
    ValueRef::Real(real) => Ok(Value::from(real)),
    ValueRef::Text(text) => Ok(Value::from(String::from_utf8_lossy(text).into_owned())),
    ValueRef::Blob(_) => Err(bad_request("the database returned a blob")),
  }
}

fn run(connection: &Connection, sql: &str, params: &[Value]) -> Result<Vec<Row>, Failure> {
  let mut statement = connection.prepare(sql)?;
  let names: Vec<String> = statement.column_names().into_iter().map(String::from).collect();
  let bound = params.iter().map(to_sql).collect::<Result<Vec<_>, _>>()?;
  let mut rows = statement.query(rusqlite::params_from_iter(bound))?;
  let mut found = Vec::new();
  while let Some(row) = rows.next()? {
    let mut object = Map::with_capacity(names.len());
    for (index, name) in names.iter().enumerate() {
      object.insert(name.clone(), from_sql(row.get_ref(index)?)?);
    }
    found.push(object);
  }
  Ok(found)
}

/// Runs one statement and returns its rows.
#[tauri::command(async)]
pub fn sql_query(
  db: State<Db>,
  trees: State<Trees>,
  tree: String,
  sql: String,
  params: Vec<Value>,
) -> Result<Vec<Row>, Failure> {
  db.with(&trees, &tree, |connection| run(connection, &sql, &params))
}

/// Runs the statements in order inside one transaction: all of them, or none. The SQL
/// plugin of Tauri cannot do this (each of its calls may run on another connection).
#[tauri::command(async)]
pub fn sql_batch(
  db: State<Db>,
  trees: State<Trees>,
  tree: String,
  statements: Vec<Statement>,
) -> Result<(), Failure> {
  db.with(&trees, &tree, |connection| {
    // Rolled back when dropped before the commit.
    let transaction = connection.transaction()?;
    for (index, statement) in statements.iter().enumerate() {
      run(&transaction, &statement.sql, &statement.params)?;
      if let Some(expected) = statement.changes {
        let actual = transaction.changes();
        if actual != expected {
          return Err(Failure::Changes { index, expected, actual });
        }
      }
    }
    transaction.commit()?;
    Ok(())
  })
}
