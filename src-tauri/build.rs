use std::env;

/// The Windows controls the dialogs need. A program without this in its manifest gets the
/// old ones, and Windows refuses to start it.
const COMMON_CONTROLS: &str = "type='win32' name='Microsoft.Windows.Common-Controls' version='6.0.0.0' \
  processorArchitecture='*' publicKeyToken='6595b64144ccf1df' language='*'";

fn main() {
  // tauri_build gives the manifest to the app only, not to examples/bridge.rs.
  if env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc") {
    println!("cargo:rustc-link-arg-examples=/MANIFEST:EMBED");
    println!("cargo:rustc-link-arg-examples=/MANIFESTDEPENDENCY:{COMMON_CONTROLS}");
  }
  tauri_build::build()
}
