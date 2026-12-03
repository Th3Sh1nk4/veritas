#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    // Peticiones a las fuentes oficiales desde la parte nativa (sin depender de CORS).
    // Las direcciones permitidas están en capabilities/default.json.
    .plugin(tauri_plugin_http::init())
    .setup(|app| {
      // Actualizaciones firmadas (solo escritorio). Clave pública y dirección en tauri.conf.json.
      #[cfg(desktop)]
      {
        app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
        app.handle().plugin(tauri_plugin_process::init())?;
      }
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
