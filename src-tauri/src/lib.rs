//! The desktop shell of Gia Phả OS: a window on the pages built by `bun run build:app`,
//! a SQLite file and a photo folder on this device for each family tree. The
//! only network code is `updates`, and only in the builds that update themselves.

mod db;
mod failure;
mod files;
mod links;
mod trees;
mod updates;

use std::{
  env,
  ffi::OsString,
  path::{Path, PathBuf},
};

use tauri::{Builder, Manager, Runtime};

/// Set to keep the family trees somewhere else than the system's folder for app data.
const DATA_DIR_VARIABLE: &str = "GIAPHA_OS_DATA_DIR";

/// The data folder of the Microsoft Store package, in the person's home folder. Windows
/// deletes what a packaged app keeps in AppData when the app is uninstalled; this stays.
const STORE_FOLDER: &str = "GiaPhaOS";
const FROM_STORE: bool = cfg!(feature = "microsoft-store");

/// The folder named by `GIAPHA_OS_DATA_DIR`, else the one of this kind of build.
fn data_folder(chosen: Option<OsString>, from_store: bool, home: &Path, app_data: &Path) -> PathBuf {
  match chosen {
    Some(folder) if !folder.is_empty() => PathBuf::from(folder),
    _ if from_store => home.join(STORE_FOLDER),
    _ => app_data.to_path_buf(),
  }
}

/// Opens the data folder for the commands: the family trees in it.
pub fn open_data<R: Runtime>(app: &impl Manager<R>) -> tauri::Result<()> {
  let path = app.path();
  let data = data_folder(env::var_os(DATA_DIR_VARIABLE), FROM_STORE, &path.home_dir()?, &path.app_data_dir()?);
  app.manage(trees::Trees::open(&data));
  app.manage(db::Db::default());
  Ok(())
}

/// The commands of the pages. Shared with `examples/bridge.rs`, which runs them without a
/// window.
pub fn with_commands<R: Runtime>(builder: Builder<R>) -> Builder<R> {
  builder.invoke_handler(tauri::generate_handler![
    db::sql_query,
    db::sql_batch,
    files::file_write,
    files::file_read,
    files::file_remove,
    files::files_dir,
    files::save_file,
    files::print_page,
    links::open_link,
    trees::kept_folder,
    trees::tree_list,
    trees::tree_create,
    trees::tree_remove,
    updates::update_check,
    updates::update_install
  ])
}

pub fn run() {
  let builder = tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_opener::init())
    .plugin(links::stay_in_app());
  #[cfg(feature = "self-update")]
  let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
  with_commands(builder)
    .setup(|app| Ok(open_data(app)?))
    .run(tauri::generate_context!())
    .expect("the app could not start");
}

#[cfg(test)]
mod tests {
  use super::*;

  fn folder(chosen: Option<&str>, from_store: bool) -> PathBuf {
    data_folder(chosen.map(OsString::from), from_store, Path::new("home"), Path::new("app-data"))
  }

  #[test]
  fn the_store_package_keeps_the_trees_in_the_home_folder() {
    assert_eq!(folder(None, true), Path::new("home").join("GiaPhaOS"));
  }

  #[test]
  fn other_builds_keep_the_trees_in_the_app_data_folder() {
    assert_eq!(folder(None, false), Path::new("app-data"));
  }

  #[test]
  fn a_folder_chosen_by_the_person_wins_in_every_build() {
    for from_store in [true, false] {
      assert_eq!(folder(Some("elsewhere"), from_store), Path::new("elsewhere"));
      assert_eq!(folder(Some(""), from_store), folder(None, from_store));
    }
  }
}
