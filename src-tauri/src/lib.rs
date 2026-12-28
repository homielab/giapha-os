//! The desktop shell of Gia Phả OS: a window on the pages built by `bun run build:app`,
//! a SQLite file and a photo folder on this device for each family tree. The
//! only network code is `updates`, and only in the builds that update themselves.

mod db;
mod failure;
mod files;
mod links;
mod trees;
mod updates;

use std::{env, path::PathBuf};

use tauri::{Builder, Manager, Runtime};

/// Set to keep the family trees somewhere else than the system's folder for app data.
const DATA_DIR_VARIABLE: &str = "GIAPHA_OS_DATA_DIR";

/// Opens the data folder for the commands: the family trees in it.
pub fn open_data<R: Runtime>(app: &impl Manager<R>) -> tauri::Result<()> {
  let data = match env::var_os(DATA_DIR_VARIABLE) {
    Some(folder) if !folder.is_empty() => PathBuf::from(folder),
    _ => app.path().app_data_dir()?,
  };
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
