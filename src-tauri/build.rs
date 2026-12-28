fn main() {
  // On Windows this also links the manifest that asks for the Common Controls the dialogs
  // need, into the app and into examples/bridge.rs alike: adding it again breaks the link.
  tauri_build::build()
}
