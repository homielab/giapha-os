use std::{
  fs,
  path::{Component, Path, PathBuf},
};

use percent_encoding::percent_decode_str;
use tauri::{
  AppHandle, Runtime, State, WebviewWindow,
  ipc::{InvokeBody, Request, Response},
};
use tauri_plugin_dialog::DialogExt;

use crate::failure::{Failure, bad_request};

/// The folder of the photos, beside the database.
pub struct FilesDir(pub PathBuf);

impl FilesDir {
  /// The file of `bucket/path`; refused when a part of it could leave the folder.
  fn locate(&self, relative: &str) -> Result<PathBuf, Failure> {
    let path = Path::new(relative);
    let plain = !relative.is_empty()
      && !relative.contains('\\')
      && path.components().all(|part| matches!(part, Component::Normal(_)));
    if plain { Ok(self.0.join(path)) } else { Err(bad_request(format!("not a file path: {relative}"))) }
  }
}

/// A header carrying text that may not be ASCII, percent-encoded by the sender.
fn header(request: &Request, name: &str) -> Result<String, Failure> {
  let value = request
    .headers()
    .get(name)
    .and_then(|value| value.to_str().ok())
    .ok_or_else(|| bad_request(format!("missing header {name}")))?;
  percent_decode_str(value)
    .decode_utf8()
    .map(|text| text.into_owned())
    .map_err(|_| bad_request(format!("header {name} is not UTF-8")))
}

fn body<'a>(request: &'a Request) -> Result<&'a [u8], Failure> {
  match request.body() {
    InvokeBody::Raw(bytes) => Ok(bytes),
    _ => Err(bad_request("expected the file's bytes as the body")),
  }
}

/// Stores the request body as `x-path`, replacing a file already there. Written beside the
/// target first, so a crash never leaves half a photo under its name.
#[tauri::command(async)]
pub fn file_write(dir: State<FilesDir>, request: Request) -> Result<(), Failure> {
  let target = dir.locate(&header(&request, "x-path")?)?;
  if let Some(folder) = target.parent() {
    fs::create_dir_all(folder)?;
  }
  let mut partial = target.clone().into_os_string();
  partial.push(".part");
  fs::write(&partial, body(&request)?)?;
  fs::rename(&partial, &target)?;
  Ok(())
}

#[tauri::command(async)]
pub fn file_read(dir: State<FilesDir>, path: String) -> Result<Response, Failure> {
  Ok(Response::new(fs::read(dir.locate(&path)?)?))
}

/// Deletes the file; one that is not there is no error.
#[tauri::command(async)]
pub fn file_remove(dir: State<FilesDir>, path: String) -> Result<(), Failure> {
  match fs::remove_file(dir.locate(&path)?) {
    Err(error) if error.kind() != std::io::ErrorKind::NotFound => Err(error.into()),
    _ => Ok(()),
  }
}

/// Where the photos are, for the addresses the pages load them from.
#[tauri::command]
pub fn files_dir(dir: State<FilesDir>) -> String {
  dir.0.to_string_lossy().into_owned()
}

/// Asks where to save a file named `x-name` and writes the request body there; `false`
/// when the person closed the dialog. The page never chooses or learns the place.
#[tauri::command(async)]
pub fn save_file<R: Runtime>(app: AppHandle<R>, request: Request) -> Result<bool, Failure> {
  let name = header(&request, "x-name")?;
  let bytes = body(&request)?;
  let mut dialog = app.dialog().file().set_file_name(&name);
  if let Some(extension) = Path::new(&name).extension().and_then(|extension| extension.to_str()) {
    dialog = dialog.add_filter(extension.to_uppercase(), &[extension]);
  }
  let Some(chosen) = dialog.blocking_save_file() else {
    return Ok(false);
  };
  let path = chosen.into_path().map_err(|error| bad_request(error.to_string()))?;
  fs::write(path, bytes)?;
  Ok(true)
}

/// Opens the system's print dialog for the page on screen (`window.print()` does nothing
/// in the app's web view).
#[tauri::command]
pub fn print_page<R: Runtime>(window: WebviewWindow<R>) -> Result<(), Failure> {
  window.print().map_err(|error| bad_request(error.to_string()))
}
