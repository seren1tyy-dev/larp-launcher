use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, process::Command};
use sysinfo::System;
use tauri::{AppHandle, Manager};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemStats { cpu_usage: f32, memory_used: u64, memory_total: u64, cpu_count: usize }

#[derive(Deserialize)]
struct FlagEntry { name: String, value: serde_json::Value, enabled: Option<bool> }

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct FlagValidation { accepted: Vec<String>, rejected: Vec<String>, count: usize }

const ALLOWED_FLAGS: &[&str] = &[
    "DFIntCSGLevelOfDetailSwitchingDistance",
    "DFIntCSGLevelOfDetailSwitchingDistanceL12",
    "DFIntCSGLevelOfDetailSwitchingDistanceL23",
    "DFIntCSGLevelOfDetailSwitchingDistanceL34",
    "FFlagHandleAltEnterFullscreenManually",
    "DFFlagTextureQualityOverrideEnabled",
    "DFIntTextureQualityOverride",
    "FIntDebugForceMSAASamples",
    "DFFlagDisableDPIScale",
    "FFlagDebugGraphicsPreferD3D11",
    "FFlagDebugSkyGray",
    "DFFlagDebugPauseVoxelizer",
    "DFIntDebugFRMQualityLevelOverride",
    "FIntFRMMaxGrassDistance",
    "FIntFRMMinGrassDistance",
    "FFlagDebugGraphicsPreferVulkan",
    "FFlagDebugGraphicsPreferOpenGL",
    "FIntGrassMovementReducedMotionFactor",
];

fn app_data_file(app: &AppHandle, name: &str) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join(name))
}

#[tauri::command]
fn app_version() -> &'static str { env!("CARGO_PKG_VERSION") }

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
    open::that("roblox://").map_err(|error| format!("Could not open Roblox: {error}"))
}

fn validate_entries(entries: Vec<FlagEntry>) -> Result<(serde_json::Map<String, serde_json::Value>, FlagValidation), String> {
    let mut output = serde_json::Map::new();
    let mut accepted = Vec::new();
    let mut rejected = Vec::new();
    for entry in entries {
        if entry.enabled == Some(false) { continue; }
        if !ALLOWED_FLAGS.contains(&entry.name.as_str()) {
            rejected.push(entry.name);
            continue;
        }
        let valid_type = match entry.name.as_str() {
            "DFFlagTextureQualityOverrideEnabled" | "DFFlagDisableDPIScale" |
            "FFlagHandleAltEnterFullscreenManually" | "FFlagDebugGraphicsPreferD3D11" |
            "FFlagDebugSkyGray" | "DFFlagDebugPauseVoxelizer" |
            "FFlagDebugGraphicsPreferVulkan" | "FFlagDebugGraphicsPreferOpenGL" => entry.value.is_boolean(),
            _ => entry.value.is_number(),
        };
        if !valid_type { rejected.push(entry.name); continue; }
        accepted.push(entry.name.clone());
        output.insert(entry.name, entry.value);
    }
    let report = FlagValidation { count: accepted.len(), accepted, rejected };
    Ok((output, report))
}

#[tauri::command]
fn validate_fflags(entries: Vec<FlagEntry>) -> Result<FlagValidation, String> {
    validate_entries(entries).map(|(_, report)| report)
}

#[tauri::command]
fn apply_fflags(app: AppHandle, entries: Vec<FlagEntry>) -> Result<FlagValidation, String> {
    #[cfg(not(target_os = "windows"))]
    { let _ = (app, entries); return Err("FFlags application is currently supported only on Windows.".into()); }
    #[cfg(target_os = "windows")]
    {
        let (settings, report) = validate_entries(entries)?;
        if !report.rejected.is_empty() {
            return Err(format!("Rejected unsupported or incorrectly typed keys: {}", report.rejected.join(", ")));
        }
        let local = std::env::var("LOCALAPPDATA").map_err(|_| "LOCALAPPDATA is unavailable".to_string())?;
        let versions = PathBuf::from(local).join("Roblox").join("Versions");
        let mut candidates = Vec::new();
        for item in fs::read_dir(&versions).map_err(|e| format!("Roblox installation not found: {e}"))? {
            let path = item.map_err(|e| e.to_string())?.path();
            if path.join("RobloxPlayerBeta.exe").is_file() { candidates.push(path); }
        }
        candidates.sort_by_key(|p| fs::metadata(p).and_then(|m| m.modified()).ok());
        let version = candidates.pop().ok_or("Could not locate an installed Roblox Player version")?;
        let target = version.join("ClientAppSettings.json");
        let backup = app_data_file(&app, "fflags-original-backup.json")?;
        if backup.exists() {
            let saved: serde_json::Value = serde_json::from_slice(&fs::read(&backup).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
            if saved["target"].as_str() != Some(target.to_string_lossy().as_ref()) {
                return Err("A backup for another Roblox version is pending. Restore it before applying again.".into());
            }
        } else {
            let original = if target.exists() { Some(fs::read(&target).map_err(|e| e.to_string())?) } else { None };
            let record = serde_json::json!({ "target": target.to_string_lossy(), "existed": original.is_some(), "contents": original.map(|b| b.iter().map(|v| format!("{v:02x}")).collect::<String>()) });
            fs::write(&backup, serde_json::to_vec_pretty(&record).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        }
        fs::write(&target, serde_json::to_vec_pretty(&settings).map_err(|e| e.to_string())?).map_err(|e| format!("Could not write Roblox settings: {e}"))?;
        Ok(report)
    }
}

#[tauri::command]
fn restore_fflags(app: AppHandle) -> Result<String, String> {
    let backup = app_data_file(&app, "fflags-original-backup.json")?;
    let raw = fs::read(&backup).map_err(|_| "No FFlags backup is available.".to_string())?;
    let record: serde_json::Value = serde_json::from_slice(&raw).map_err(|e| e.to_string())?;
    let target = PathBuf::from(record["target"].as_str().ok_or("Invalid backup path")?);
    if record["existed"] == true {
        let hex = record["contents"].as_str().ok_or("Invalid backup contents")?;
        if hex.len() % 2 != 0 { return Err("Corrupt backup".into()); }
        let bytes = (0..hex.len()).step_by(2).map(|i| u8::from_str_radix(&hex[i..i+2], 16).map_err(|e| e.to_string())).collect::<Result<Vec<_>,_>>()?;
        fs::write(&target, bytes).map_err(|e| e.to_string())?;
    } else if target.exists() { fs::remove_file(&target).map_err(|e| e.to_string())?; }
    fs::remove_file(backup).map_err(|e| e.to_string())?;
    Ok("Original Roblox configuration restored.".into())
}

#[tauri::command]
fn set_windows_power_mode(app: AppHandle, mode: String) -> Result<String, String> {
    #[cfg(not(target_os = "windows"))]
    { let _ = (app, mode); return Err("Windows power profiles are available only on Windows.".into()); }
    #[cfg(target_os = "windows")]
    {
        let output = Command::new("powercfg").args(["/getactivescheme"]).output().map_err(|e| e.to_string())?;
        if !output.status.success() { return Err(String::from_utf8_lossy(&output.stderr).to_string()); }
        let text = String::from_utf8_lossy(&output.stdout);
        let current = text.split_whitespace().find(|s| s.len() == 36 && s.matches('-').count() == 4).ok_or("Could not read active power plan")?.to_string();
        let backup = app_data_file(&app, "power-plan-backup.json")?;
        if !backup.exists() { fs::write(&backup, &current).map_err(|e| e.to_string())?; }
        let target = match mode.as_str() {
            "balanced" => "381b4222-f694-41f0-9685-ff5bb260df2e",
            "performance" => "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c",
            _ => return Err("Choose balanced or performance.".into()),
        };
        let result = Command::new("powercfg").args(["/setactive", target]).output().map_err(|e| e.to_string())?;
        if !result.status.success() { return Err(String::from_utf8_lossy(&result.stderr).to_string()); }
        Ok(format!("Windows power plan changed to {mode}. Previous plan saved for restore."))
    }
}

#[tauri::command]
fn restore_windows_power_mode(app: AppHandle) -> Result<String, String> {
    #[cfg(not(target_os = "windows"))]
    { let _ = app; return Err("Windows power profiles are available only on Windows.".into()); }
    #[cfg(target_os = "windows")]
    {
        let backup = app_data_file(&app, "power-plan-backup.json")?;
        let guid = fs::read_to_string(&backup).map_err(|_| "No saved power plan is available.".to_string())?;
        let result = Command::new("powercfg").args(["/setactive", guid.trim()]).output().map_err(|e| e.to_string())?;
        if !result.status.success() { return Err(String::from_utf8_lossy(&result.stderr).to_string()); }
        fs::remove_file(backup).map_err(|e| e.to_string())?;
        Ok("Your previous Windows power plan has been restored.".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            app_version, system_stats, launch_roblox, validate_fflags, apply_fflags,
            restore_fflags, set_windows_power_mode, restore_windows_power_mode
        ])
        .run(tauri::generate_context!())
        .expect("error while running LARP Launcher");
}


#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_only_officially_allowlisted_flags_with_expected_types() {
        let entries = vec![
            FlagEntry { name: "DFFlagDisableDPIScale".into(), value: serde_json::json!(true), enabled: Some(true) },
            FlagEntry { name: "DFIntTextureQualityOverride".into(), value: serde_json::json!(2), enabled: Some(true) },
            FlagEntry { name: "DFIntTaskSchedulerTargetFps".into(), value: serde_json::json!(240), enabled: Some(true) },
            FlagEntry { name: "DFFlagDisableDPIScale".into(), value: serde_json::json!("true"), enabled: Some(true) },
        ];
        let (_, report) = validate_entries(entries).expect("validation should run");
        assert_eq!(report.accepted, vec!["DFFlagDisableDPIScale", "DFIntTextureQualityOverride"]);
        assert_eq!(report.rejected, vec!["DFIntTaskSchedulerTargetFps", "DFFlagDisableDPIScale"]);
    }

    #[test]
    fn disabled_entries_are_not_written() {
        let entries = vec![FlagEntry {
            name: "DFFlagDisableDPIScale".into(),
            value: serde_json::json!(true),
            enabled: Some(false),
        }];
        let (settings, report) = validate_entries(entries).expect("validation should run");
        assert!(settings.is_empty());
        assert_eq!(report.count, 0);
    }
}
