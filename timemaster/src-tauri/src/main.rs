#![cfg_attr(
    all(not(debug_assertions), target_os = "windowsystem = "windows"),
    windows_subs"
)]

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_notification::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
