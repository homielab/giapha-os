//! The app's commands without a window, for `connectors/contract/shell.test.ts`: each line
//! on stdin is one call (`{"id", "cmd", "args"}`, or `"raw"` (base64) + `"headers"` for a
//! file's bytes), sent through Tauri's own command handling, answered by one line on
//! stdout. The data folder is `GIAPHA_OS_DATA_DIR`.

use std::io::{BufRead, Write};

use base64::{Engine, engine::general_purpose::STANDARD};
use serde_json::{Value, json};
use tauri::{
  WebviewWindowBuilder,
  http::{HeaderMap, HeaderName, HeaderValue},
  ipc::{CallbackFn, InvokeBody, InvokeResponseBody},
  test::{INVOKE_KEY, get_ipc_response, mock_builder, mock_context, noop_assets},
  webview::InvokeRequest,
};

fn main() {
  let app = giapha_os_lib::with_commands(mock_builder())
    .build(mock_context(noop_assets()))
    .expect("the commands could not be set up");
  giapha_os_lib::open_data(&app).expect("the data folder could not be opened");
  let webview = WebviewWindowBuilder::new(&app, "main", Default::default())
    .build()
    .expect("no window to call from");

  let mut stdout = std::io::stdout().lock();
  for line in std::io::stdin().lock().lines() {
    let call: Value = serde_json::from_str(&line.expect("stdin")).expect("a JSON line");
    let mut headers = HeaderMap::new();
    for (name, value) in call["headers"].as_object().into_iter().flatten() {
      headers.insert(
        HeaderName::from_bytes(name.as_bytes()).expect("a header name"),
        HeaderValue::from_str(value.as_str().unwrap_or_default()).expect("a header value"),
      );
    }
    let body = match call["raw"].as_str() {
      Some(raw) => InvokeBody::Raw(STANDARD.decode(raw).expect("base64")),
      None => InvokeBody::Json(call["args"].clone()),
    };
    let answer = get_ipc_response(
      &webview,
      InvokeRequest {
        cmd: call["cmd"].as_str().expect("cmd").into(),
        callback: CallbackFn(0),
        error: CallbackFn(1),
        // The address of the app's own pages: other origins may not call commands.
        url: if cfg!(windows) { "http://tauri.localhost" } else { "tauri://localhost" }.parse().expect("url"),
        body,
        headers,
        invoke_key: INVOKE_KEY.to_string(),
      },
    );
    let reply = match answer {
      Ok(InvokeResponseBody::Json(text)) => {
        json!({ "id": call["id"], "ok": serde_json::from_str::<Value>(&text).expect("JSON") })
      }
      Ok(InvokeResponseBody::Raw(bytes)) => json!({ "id": call["id"], "raw": STANDARD.encode(bytes) }),
      Err(error) => json!({ "id": call["id"], "err": error }),
    };
    writeln!(stdout, "{reply}").expect("stdout");
    stdout.flush().expect("stdout");
  }
}
