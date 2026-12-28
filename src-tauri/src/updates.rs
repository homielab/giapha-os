//! New versions of the app. Only a build with the `self-update` feature looks for them, in
//! the `latest.json` of the newest GitHub release, and installs only a file signed with the
//! key whose public half is in `tauri.release.conf.json`. Any other build (the Microsoft
//! Store's, one built from source) answers that there is none and contacts nobody.

use tauri::{AppHandle, Runtime};

use crate::failure::Failure;

/// The number of a newer version, or nothing when this is the newest.
#[tauri::command]
pub async fn update_check<R: Runtime>(app: AppHandle<R>) -> Result<Option<String>, Failure> {
  released::check(app).await
}

/// Downloads the newer version, puts it in place of this one and starts it.
#[tauri::command]
pub async fn update_install<R: Runtime>(app: AppHandle<R>) -> Result<(), Failure> {
  released::install(app).await
}

#[cfg(feature = "self-update")]
mod released {
  use std::time::Duration;

  use tauri::{AppHandle, Runtime};
  use tauri_plugin_updater::{Error, Update, UpdaterExt};

  use crate::failure::{Failure, bad_request};

  fn failed(error: Error) -> Failure {
    bad_request(error.to_string())
  }

  async fn newer<R: Runtime>(app: &AppHandle<R>) -> Result<Option<Update>, Failure> {
    // The limit is for the question only: the download takes as long as it needs.
    let updater = app.updater_builder().timeout(Duration::from_secs(20)).build().map_err(failed)?;
    updater.check().await.map_err(failed)
  }

  pub async fn check<R: Runtime>(app: AppHandle<R>) -> Result<Option<String>, Failure> {
    Ok(newer(&app).await?.map(|update| update.version))
  }

  pub async fn install<R: Runtime>(app: AppHandle<R>) -> Result<(), Failure> {
    let update = newer(&app).await?.ok_or_else(|| bad_request("this is the newest version"))?;
    // On Windows the app ends in here: the installer starts the new version.
    update.download_and_install(|_, _| {}, || {}).await.map_err(failed)?;
    app.restart()
  }
}

#[cfg(not(feature = "self-update"))]
mod released {
  use tauri::{AppHandle, Runtime};

  use crate::failure::{Failure, bad_request};

  pub async fn check<R: Runtime>(_app: AppHandle<R>) -> Result<Option<String>, Failure> {
    Ok(None)
  }

  pub async fn install<R: Runtime>(_app: AppHandle<R>) -> Result<(), Failure> {
    Err(bad_request("this build does not update itself"))
  }
}
