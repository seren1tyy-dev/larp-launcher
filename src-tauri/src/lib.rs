use serde::Serialize;
use sysinfo::System;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemStats {
    cpu_usage: f32,
    memory_used: u64,
    memory_total: u64,
    cpu_count: usize,
}

#[tauri::command]
fn app_version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

#[tauri::command]
fn system_stats() -> SystemStats {
    let mut system = System::new_all();
    system.refresh_all();
    SystemStats {
        cpu_usage: system.global_cpu_usage(),
        memory_used: system.used_memory(),
        memory_total: system.total_memory(),
        cpu_count: system.cpus().len(),
    }
}

#[tauri::command]
fn launch_roblox() -> Result<(), String> {
    open::that("roblox://").map_err(|error| {
        format!("Could not open the official Roblox protocol handler: {error}")
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![app_version, system_stats, launch_roblox])
        .run(tauri::generate_context!())
        .expect("error while running LARP Launcher");
}
