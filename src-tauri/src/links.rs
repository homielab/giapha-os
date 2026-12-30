use tauri::{
  AppHandle, Runtime, Url,
  plugin::{Builder, TauriPlugin},
};
use tauri_plugin_opener::OpenerExt;

use crate::failure::{Failure, bad_request};

/// A link to a website: only these leave the app, and only into the system's browser.
fn is_web(url: &Url) -> bool {
  matches!(url.scheme(), "http" | "https")
}

/// The app's own pages: the bundled files, and the dev server of `tauri dev`.
fn is_own(url: &Url) -> bool {
  #[allow(clippy::match_like_matches_macro)] // one rule per line reads better
  match (url.scheme(), url.host_str()) {
    ("tauri", _) => true,
    ("http" | "https", Some("tauri.localhost")) => true,
    ("http", Some("localhost")) => cfg!(debug_assertions),
    _ => false,
  }
}

/// Opens a website in the system's browser.
#[tauri::command]
pub fn open_link<R: Runtime>(app: AppHandle<R>, url: String) -> Result<(), Failure> {
  let parsed = Url::parse(&url).map_err(|error| bad_request(error.to_string()))?;
  if !is_web(&parsed) || is_own(&parsed) {
    return Err(bad_request(format!("not a web link: {url}")));
  }
  app.opener().open_url(parsed.as_str(), None::<&str>).map_err(|error| bad_request(error.to_string()))
}

/// Keeps the window on the app's own pages: it never loads a website.
pub fn stay_in_app<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("stay-in-app").on_navigation(|_webview, url| is_own(url)).build()
}
