use std::{
  fs, io,
  path::{Path, PathBuf},
  time::{SystemTime, UNIX_EPOCH},
};

use serde::Serialize;
use tauri::State;

use crate::{
  db::Db,
  failure::{Failure, bad_request},
};

const DATABASE: &str = "giapha.db";
const FILES: &str = "files";
const NAME: &str = "name.txt";
const MAX_NAME_CHARS: usize = 100;
/// The folder of the tree an app from before there were several trees left in the data
/// folder itself.
const FIRST_TREE: &str = "0";

/// The family trees of this device: one folder each under `trees/`, holding the tree's
/// database, its photos and its name. Every command names its tree, so a page that is
/// still open on another tree can never write into this one.
pub struct Trees(PathBuf);

#[derive(Serialize)]
pub struct Tree {
  id: String,
  name: String,
}

impl Trees {
  pub fn open(data: &Path) -> Self {
    let trees = Trees(data.join("trees"));
    // A folder that cannot be made shows as the first command's error on the screen.
    let _ = fs::create_dir_all(&trees.0);
    let (old, first) = (data.join(DATABASE), trees.0.join(FIRST_TREE));
    if old.is_file() && !first.join(DATABASE).exists() && fs::create_dir_all(&first).is_ok() {
      let _ = fs::rename(data.join(FILES), first.join(FILES));
      let _ = fs::rename(old, first.join(DATABASE));
    }
    trees
  }

  /// The folder of a tree that exists. An id is lower-case letters and digits only, so it
  /// cannot name anything outside `trees/`.
  fn folder(&self, id: &str) -> Result<PathBuf, Failure> {
    let plain = !id.is_empty()
      && id.len() <= 40
      && id.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit());
    let folder = self.0.join(id);
    if plain && folder.is_dir() { Ok(folder) } else { Err(bad_request(format!("no such family tree: {id}"))) }
  }

  pub fn database(&self, id: &str) -> Result<PathBuf, Failure> {
    Ok(self.folder(id)?.join(DATABASE))
  }

  /// The folder of the tree's photos.
  pub fn files(&self, id: &str) -> Result<PathBuf, Failure> {
    Ok(self.folder(id)?.join(FILES))
  }
}

/// The data folder, when it is one that stays after the app is uninstalled: the Microsoft
/// Store package's. The start screen tells where it is.
#[tauri::command]
pub fn kept_folder(trees: State<Trees>) -> Option<String> {
  let data = trees.0.parent().filter(|_| crate::FROM_STORE)?;
  Some(data.to_string_lossy().into_owned())
}

/// The trees on this device, oldest first.
#[tauri::command(async)]
pub fn tree_list(trees: State<Trees>) -> Result<Vec<Tree>, Failure> {
  let mut found = Vec::new();
  for entry in fs::read_dir(&trees.0)? {
    let id = entry?.file_name().to_string_lossy().into_owned();
    if let Ok(folder) = trees.folder(&id) {
      let name = fs::read_to_string(folder.join(NAME)).unwrap_or_default().trim().to_owned();
      found.push(Tree { id, name });
    }
  }
  // An id is the time the tree was made; the shorter id is the older tree.
  found.sort_by(|a, b| (a.id.len(), &a.id).cmp(&(b.id.len(), &b.id)));
  Ok(found)
}

/// Makes an empty tree; its database gets the schema when the pages first open it.
#[tauri::command(async)]
pub fn tree_create(trees: State<Trees>, name: String) -> Result<Tree, Failure> {
  let name = name.trim();
  if name.is_empty() || name.chars().count() > MAX_NAME_CHARS {
    return Err(bad_request("a family tree needs a name of at most 100 characters"));
  }
  let mut stamp = SystemTime::now().duration_since(UNIX_EPOCH).map_or(1, |since| since.as_millis());
  let (id, folder) = loop {
    let id = format!("{stamp:x}");
    let folder = trees.0.join(&id);
    match fs::create_dir(&folder) {
      Ok(()) => break (id, folder),
      Err(error) if error.kind() == io::ErrorKind::AlreadyExists => stamp += 1,
      Err(error) => return Err(error.into()),
    }
  };
  fs::create_dir(folder.join(FILES))?;
  fs::write(folder.join(NAME), name)?;
  Ok(Tree { id, name: name.to_owned() })
}

/// Deletes the tree for good: its database and every photo. The pages ask first.
#[tauri::command(async)]
pub fn tree_remove(trees: State<Trees>, db: State<Db>, tree: String) -> Result<(), Failure> {
  let folder = trees.folder(&tree)?;
  // Windows does not delete a file that is open.
  db.close(&tree);
  fs::remove_dir_all(folder)?;
  Ok(())
}
