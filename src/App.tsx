import { useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Activity, Gamepad2, Gauge, SlidersHorizontal, Settings, ShieldCheck,
  Zap, ChevronRight, CircleHelp, Cpu, MemoryStick, Monitor, Search,
  Plus, Trash2, Download, Upload, Play, Check,
  AlertTriangle, HardDrive, RefreshCw
} from "lucide-react";

type Page = "Overview" | "FFlags" | "Performance" | "Settings";
type Flag = { name: string; value: string | number | boolean; enabled: boolean; note?: string };
type FlagProfile = { id: string; name: string; flags: Flag[]; updatedAt: string };
type SystemStats = { cpuUsage: number; memoryUsed: number; memoryTotal: number; cpuCount: number };
const STORAGE_KEY = "larp.flagProfiles.v1";
const PRESET_KEY = "larp.performancePreset.v1";
const THEME_KEY = "larp.theme.v1";

const nav: { label: Page; icon: typeof Gamepad2 }[] = [
  { label: "Overview", icon: Gamepad2 }, { label: "FFlags", icon: SlidersHorizontal },
  { label: "Performance", icon: Gauge }, { label: "Settings", icon: Settings }
];
const presets = [
  { name: "Competitive", detail: "Prioritise responsiveness", tag: "LOW LATENCY" },
  { name: "Maximum FPS", detail: "Use supported performance options", tag: "PERFORMANCE" },
  { name: "Balanced", detail: "A practical everyday setup", tag: "DEFAULT" },
  { name: "Potato PC", detail: "Prefer lighter visual settings", tag: "LOW SPEC" },
  { name: "Custom", detail: "Your own configuration", tag: "PERSONAL" }
];
const emptyProfile = (): FlagProfile => ({ id: crypto.randomUUID(), name: "My profile", flags: [], updatedAt: new Date().toISOString() });
function readProfiles(): FlagProfile[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value.filter((p) => p && typeof p.name === "string" && Array.isArray(p.flags)) : [];
  } catch { return []; }
}
function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  return bytes >= 1024 ** 3 ? (bytes / 1024 ** 3).toFixed(1) + " GB" : (bytes / 1024 ** 2).toFixed(0) + " MB";
}

function App() {
  const [page, setPage] = useState<Page>("Overview");
  const [preset, setPreset] = useState(() => localStorage.getItem(PRESET_KEY) || "Balanced");
  const [profiles, setProfiles] = useState<FlagProfile[]>(readProfiles);
  const [activeProfileId, setActiveProfileId] = useState(() => readProfiles()[0]?.id || "");
  const [flagSearch, setFlagSearch] = useState("");
  const [flagName, setFlagName] = useState("");
  const [flagValue, setFlagValue] = useState("true");
  const [flagType, setFlagType] = useState<"boolean" | "number" | "string">("boolean");
  const [flagNote, setFlagNote] = useState("");
  const [robloxStatus, setRobloxStatus] = useState("Ready to launch via Roblox protocol");
  const [launching, setLaunching] = useState(false);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [statsError, setStatsError] = useState("Open the desktop app to enable live system telemetry.");
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || "violet");
  const [toast, setToast] = useState("");
  const [nativeBusy, setNativeBusy] = useState(false);
  const [nativeStatus, setNativeStatus] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const visibleFlags = useMemo(() => (activeProfile?.flags || []).filter((f) => f.name.toLowerCase().includes(flagSearch.toLowerCase())), [activeProfile, flagSearch]);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles)); }, [profiles]);
  useEffect(() => { localStorage.setItem(PRESET_KEY, preset); }, [preset]);
  useEffect(() => { localStorage.setItem(THEME_KEY, theme); document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    let alive = true;
    const update = async () => {
      try {
        const next = await invoke<SystemStats>("system_stats");
        if (alive) { setStats(next); setStatsError(""); }
      } catch {
        if (alive) setStatsError("Live telemetry is available in the installed desktop build.");
      }
    };
    void update();
    const timer = window.setInterval(update, 2500);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2600); };
  const updateActiveProfile = (updater: (profile: FlagProfile) => FlagProfile) => {
    if (!activeProfile) return;
    setProfiles((current) => current.map((p) => p.id === activeProfile.id ? updater({ ...p, updatedAt: new Date().toISOString() }) : p));
  };
  const selectPreset = (name: string) => { setPreset(name); notify(name + " profile selected."); };
  const addProfile = () => {
    const profile = emptyProfile();
    setProfiles((current) => [...current, profile]);
    setActiveProfileId(profile.id);
    notify("New profile created.");
  };
  const addFlag = () => {
    const cleanName = flagName.trim();
    if (!activeProfile) { notify("Create a profile first."); return; }
    if (!/^(F|DF|FFlag|DFFlag|FInt|DFInt|FString|DFString)[A-Za-z0-9_]*$/.test(cleanName)) {
      notify("Enter a plausible Roblox flag key (F/DF prefix)."); return;
    }
    if (activeProfile.flags.some((f) => f.name === cleanName)) { notify("This key already exists in the profile."); return; }
    let value: string | number | boolean = flagValue;
    if (flagType === "boolean") value = flagValue === "true";
    if (flagType === "number") {
      const parsed = Number(flagValue);
      if (!Number.isFinite(parsed)) { notify("Enter a valid number."); return; }
      value = parsed;
    }
    updateActiveProfile((p) => ({ ...p, flags: [...p.flags, { name: cleanName, value, enabled: true, note: flagNote.trim() }] }));
    setFlagName(""); setFlagValue("true"); setFlagNote(""); notify("Flag saved to local profile.");
  };
  const exportProfile = () => {
    if (!activeProfile) return;
    const blob = new Blob([JSON.stringify({ format: "larp-fflags-profile", version: 1, profile: activeProfile }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "larp-" + activeProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".json"; anchor.click();
    URL.revokeObjectURL(url); notify("Profile exported.");
  };
  const importProfile = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const candidate = parsed.profile || parsed;
      if (!candidate || typeof candidate.name !== "string" || !Array.isArray(candidate.flags)) throw new Error("Invalid profile");
      const flags = candidate.flags.map((f: unknown) => {
        if (!f || typeof f !== "object") throw new Error("Invalid flag");
        const item = f as Record<string, unknown>;
        if (typeof item.name !== "string" || !/^(F|DF|FFlag|DFFlag|FInt|DFInt|FString|DFString)[A-Za-z0-9_]*$/.test(item.name)) throw new Error("Invalid key");
        if (!["string", "number", "boolean"].includes(typeof item.value)) throw new Error("Invalid value");
        return { name: item.name, value: item.value as string | number | boolean, enabled: item.enabled !== false, note: typeof item.note === "string" ? item.note : "" };
      });
      const profile: FlagProfile = { id: crypto.randomUUID(), name: candidate.name.slice(0, 60), flags, updatedAt: new Date().toISOString() };
      setProfiles((current) => [...current, profile]); setActiveProfileId(profile.id); notify("Profile imported and validated.");
    } catch { notify("Import failed: invalid profile JSON."); }
    if (fileInput.current) fileInput.current.value = "";
  };
  const applyAllowedFlags = async () => {
    if (!activeProfile) return;
    setNativeBusy(true);
    try {
      const report = await invoke<{ count: number; accepted: string[]; rejected: string[] }>("apply_fflags", { entries: activeProfile.flags });
      setNativeStatus(`${report.count} official allowlisted flag(s) applied. Restart Roblox to load them.`);
      notify(`${report.count} authorized flag(s) applied.`);
    } catch (error) { setNativeStatus(String(error)); }
    finally { setNativeBusy(false); }
  };
  const restoreAllowedFlags = async () => {
    setNativeBusy(true);
    try { const message = await invoke<string>("restore_fflags"); setNativeStatus(message); notify("Original Roblox settings restored."); }
    catch (error) { setNativeStatus(String(error)); }
    finally { setNativeBusy(false); }
  };
  const setPowerMode = async (mode: string) => {
    setNativeBusy(true);
    try { const message = await invoke<string>("set_windows_power_mode", { mode }); setNativeStatus(message); notify("Windows power profile updated."); }
    catch (error) { setNativeStatus(String(error)); }
    finally { setNativeBusy(false); }
  };
  const restorePowerMode = async () => {
    setNativeBusy(true);
    try { const message = await invoke<string>("restore_windows_power_mode"); setNativeStatus(message); notify("Previous Windows power plan restored."); }
    catch (error) { setNativeStatus(String(error)); }
    finally { setNativeBusy(false); }
  };
  const launchRoblox = async () => {
    setLaunching(true);
    try { await invoke("launch_roblox"); setRobloxStatus("Roblox launch request sent."); }
    catch (error) { setRobloxStatus("Could not open Roblox: " + String(error)); }
    finally { setLaunching(false); }
  };
  const removeProfile = () => {
    if (!activeProfile) return;
    const next = profiles.filter((p) => p.id !== activeProfile.id);
    setProfiles(next); setActiveProfileId(next[0]?.id || ""); notify("Profile deleted.");
  };

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">L</div><div><strong>LARP</strong><span>ROBLOX LAUNCHER</span></div></div>
        <div className="side-label">WORKSPACE</div>
        <nav>{nav.map(({ label, icon: Icon }) => <button key={label} className={page === label ? "nav-item active" : "nav-item"} onClick={() => setPage(label)}><Icon size={17} /><span>{label}</span>{page === label && <i />}</button>)}</nav>
        <div className="sidebar-bottom"><div className="status-dot" /><span>Desktop workspace</span><span className="version">v0.2.0</span></div>
      </aside>

      <section className="main-panel">
        <header className="topbar"><div className="breadcrumb">LARP <ChevronRight size={13} /> <span>{page}</span></div><div className="top-actions"><span className="system-status"><i /> LOCAL APP</span><button className="icon-button" title="LARP help" onClick={() => notify("LARP help: configure profiles locally; only supported Roblox settings should be used.")}><CircleHelp size={17} /></button></div></header>
        <div className="content">
          {page === "Overview" && <>
            <section className="welcome"><div><div className="eyebrow"><span /> DESKTOP EXPERIENCE</div><h1>Play smarter.<br /><em>Stay in control.</em></h1><p>A cleaner way to launch Roblox and manage your setup.</p><div className="welcome-actions"><button className="primary-button" disabled={launching} onClick={launchRoblox}><Play size={16} /> {launching ? "Launching…" : "Launch Roblox"} <ChevronRight size={16} /></button><span className="muted-note">{robloxStatus}</span></div></div><div className="orbit-art" aria-label="Crypto-inspired visual identity"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="coin coin-btc">₿</div><div className="coin coin-sol">◎</div><div className="coin coin-eth">◆</div><div className="orbit-core">L</div></div></section>
            <div className="section-heading"><div><span className="eyebrow">YOUR SETUP</span><h2>Quick overview</h2></div><span className="subtle">LOCAL · PRIVATE</span></div>
            <div className="stat-grid">
              <article className="stat-card"><div className="stat-icon purple"><Activity size={18} /></div><span>FPS MONITOR</span><strong>—</strong><small>Game frame telemetry not exposed</small></article>
              <article className="stat-card"><div className="stat-icon blue"><Cpu size={18} /></div><span>CPU USAGE</span><strong>{stats ? stats.cpuUsage.toFixed(0) + "%" : "—"}</strong><small>{stats ? stats.cpuCount + " logical processors" : statsError}</small></article>
              <article className="stat-card"><div className="stat-icon green"><MemoryStick size={18} /></div><span>MEMORY</span><strong>{stats ? Math.round(stats.memoryUsed / stats.memoryTotal * 100) + "%" : "—"}</strong><small>{stats ? formatBytes(stats.memoryUsed) + " / " + formatBytes(stats.memoryTotal) : "Desktop telemetry pending"}</small></article>
              <article className="stat-card"><div className="stat-icon orange"><Monitor size={18} /></div><span>ROBLOX CLIENT</span><strong className="small-value">Protocol</strong><small>Launch through official Roblox handler</small></article>
            </div>
            <div className="lower-grid">
              <section className="panel-card"><div className="card-heading"><div><span className="eyebrow">PERFORMANCE</span><h3>Choose a preset</h3></div><Zap size={18} /></div><div className="preset-list">{presets.map((item) => <button key={item.name} onClick={() => selectPreset(item.name)} className={preset === item.name ? "preset selected" : "preset"}><span className="preset-radio" /><span className="preset-copy"><b>{item.name}</b><small>{item.detail}</small></span><span className="preset-tag">{item.tag}</span></button>)}</div><p className="footnote">Presets save your preference; they do not apply undocumented Windows tweaks.</p></section>
              <section className="panel-card crypto-card"><div className="card-heading"><div><span className="eyebrow">VISUAL IDENTITY</span><h3>Crypto-inspired. Roblox-focused.</h3></div><ShieldCheck size={18} /></div><p>Bitcoin, Solana and Ethereum inspire our colour accents. LARP does not connect wallets, trade or handle tokens.</p><div className="crypto-row"><span className="crypto-badge btc">₿</span><div><b>Bitcoin</b><small>Orange accent</small></div><span className="crypto-badge sol">◎</span><div><b>Solana</b><small>Gradient accent</small></div></div><div className="crypto-row"><span className="crypto-badge eth">◆</span><div><b>Ethereum</b><small>Geometric mark</small></div><span className="crypto-badge larp">L</span><div><b>LARP</b><small>Our identity</small></div></div></section>
            </div>
          </>}

          {page === "FFlags" && <section className="page-intro"><span className="eyebrow">LOCAL PROFILE WORKSPACE</span><h1>FFlags <em>Manager</em></h1><p>Create, validate, organise and export local configuration profiles.</p>
            <div className="notice"><ShieldCheck size={18} /><div><b>Compatibility and safety</b><span>Roblox controls which client flags are accepted. LARP stores and validates your JSON locally; it does not force unsupported flags into the client or bypass Roblox restrictions.</span></div></div>
            <div className="fflag-toolbar"><label className="field-label">ACTIVE PROFILE<select value={activeProfile?.id || ""} onChange={(e) => setActiveProfileId(e.target.value)}><option value="" disabled>No profile selected</option>{profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button className="secondary-button" onClick={addProfile}><Plus size={14} /> New profile</button><button className="secondary-button" disabled={!activeProfile} onClick={exportProfile}><Download size={14} /> Export JSON</button><button className="secondary-button" onClick={() => fileInput.current?.click()}><Upload size={14} /> Import</button><button className="primary-button" disabled={!activeProfile || nativeBusy} onClick={applyAllowedFlags}><Check size={14} /> Apply allowed flags</button><button className="secondary-button" disabled={nativeBusy} onClick={restoreAllowedFlags}><RefreshCw size={14} /> Restore backup</button><input ref={fileInput} hidden type="file" accept=".json,application/json" onChange={(e) => void importProfile(e.target.files?.[0])} /></div>{nativeStatus && <div className="notice"><ShieldCheck size={18} /><div><b>Native engine</b><span>{nativeStatus}</span></div></div>}
            {!activeProfile ? <div className="empty-state"><SlidersHorizontal size={26} /><b>No FFlags profile yet</b><span>Create a profile to start organising your local settings.</span><button className="primary-button" onClick={addProfile}><Plus size={15} /> Create first profile</button></div> : <>
              <div className="profile-header"><div><b>{activeProfile.name}</b><small>{activeProfile.flags.length} entries · saved locally</small></div><button className="icon-button danger-icon" title="Delete profile" onClick={removeProfile}><Trash2 size={16} /></button></div>
              <div className="flag-editor"><div className="editor-title"><b><Plus size={15} /> Add configuration entry</b><span>Keys are syntax-checked, not verified as supported by Roblox.</span></div><div className="flag-form"><label className="field-label">FLAG KEY<input value={flagName} onChange={(e) => setFlagName(e.target.value)} placeholder="e.g. DFIntExampleSetting" /></label><label className="field-label">TYPE<select value={flagType} onChange={(e) => { setFlagType(e.target.value as "boolean" | "number" | "string"); setFlagValue(e.target.value === "boolean" ? "true" : ""); }}><option value="boolean">Boolean</option><option value="number">Number</option><option value="string">String</option></select></label><label className="field-label">VALUE{flagType === "boolean" ? <select value={flagValue} onChange={(e) => setFlagValue(e.target.value)}><option value="true">true</option><option value="false">false</option></select> : <input value={flagValue} onChange={(e) => setFlagValue(e.target.value)} placeholder="Value" />}</label><label className="field-label">NOTE (OPTIONAL)<input value={flagNote} onChange={(e) => setFlagNote(e.target.value)} placeholder="What is this entry for?" /></label><button className="primary-button add-flag" onClick={addFlag}><Plus size={15} /> Add entry</button></div></div>
              <div className="flag-list-heading"><div><b>Profile entries</b><small>Disabled entries remain in the profile but are not selected.</small></div><label className="search-field"><Search size={14} /><input value={flagSearch} onChange={(e) => setFlagSearch(e.target.value)} placeholder="Search keys" /></label></div>
              {visibleFlags.length === 0 ? <div className="empty-state compact"><SlidersHorizontal size={22} /><b>{activeProfile.flags.length ? "No matching entries" : "Your profile is empty"}</b><span>Add an entry above or import a JSON profile.</span></div> : <div className="flag-table">{visibleFlags.map((flag) => <div className="flag-row" key={flag.name}><div className="flag-info"><b>{flag.name}</b><small>{flag.note || typeof flag.value}</small></div><code>{String(flag.value)}</code><label className="toggle"><input type="checkbox" checked={flag.enabled} onChange={(e) => updateActiveProfile((p) => ({ ...p, flags: p.flags.map((f) => f.name === flag.name ? { ...f, enabled: e.target.checked } : f) }))} /><span /></label><button className="icon-button danger-icon" title="Remove entry" onClick={() => updateActiveProfile((p) => ({ ...p, flags: p.flags.filter((f) => f.name !== flag.name) }))}><Trash2 size={14} /></button></div>)}</div>}
              <p className="footnote">Profiles are stored in this app's local browser storage. Export a backup before clearing app data. No flags are automatically injected into Roblox.</p>
            </>}
          </section>}

          {page === "Performance" && <section className="page-intro"><span className="eyebrow">SYSTEM INSIGHTS</span><h1>Performance <em>Center</em></h1><p>Live system telemetry and safe preset management. Actual in-game FPS needs a supported game-side measurement source.</p>
            <div className="metric-grid"><div className="metric"><Cpu /><b>CPU LOAD</b><strong>{stats ? stats.cpuUsage.toFixed(1) + "%" : "—"}</strong><small>{stats ? stats.cpuCount + " logical processors" : statsError}</small></div><div className="metric"><MemoryStick /><b>RAM USED</b><strong>{stats ? formatBytes(stats.memoryUsed) : "—"}</strong><small>{stats ? formatBytes(stats.memoryTotal) + " total" : "Desktop telemetry pending"}</small></div><div className="metric"><Monitor /><b>GPU</b><strong>—</strong><small>GPU telemetry adapter not configured</small></div><div className="metric"><Activity /><b>GAME FPS</b><strong>—</strong><small>Roblox does not expose a supported FPS API here</small></div></div>
            <div className="panel-card performance-presets"><div className="card-heading"><div><span className="eyebrow">QUICK PROFILES</span><h3>Performance presets</h3></div><Zap size={18} /></div><div className="preset-list">{presets.map((item) => <button key={item.name} onClick={() => selectPreset(item.name)} className={preset === item.name ? "preset selected" : "preset"}><span className="preset-radio" /><span className="preset-copy"><b>{item.name}</b><small>{item.detail}</small></span><span className="preset-tag">{item.tag}</span></button>)}</div><p className="footnote">These presets currently save a profile choice only. No claims of guaranteed FPS gains.</p></div>
            <div className="panel-card performance-presets"><div className="card-heading"><div><span className="eyebrow">WINDOWS POWER</span><h3>Reversible power profile</h3></div><Zap size={18} /></div><p className="footnote">Switch between Windows Balanced and High performance. LARP saves your previous plan before changing it.</p><div className="welcome-actions"><button className="secondary-button" disabled={nativeBusy} onClick={() => setPowerMode("balanced")}>Windows Balanced</button><button className="primary-button" disabled={nativeBusy} onClick={() => setPowerMode("performance")}>High performance</button><button className="secondary-button" disabled={nativeBusy} onClick={restorePowerMode}><RefreshCw size={14} /> Restore previous</button></div>{nativeStatus && <p className="footnote">{nativeStatus}</p>}</div><div className="notice"><ShieldCheck size={18} /><div><b>Safe by design</b><span>LARP will not disable Defender, kill critical processes, change undocumented registry keys or promise impossible FPS gains. Future optimisation actions will be individually explained and reversible.</span></div></div>
          </section>}

          {page === "Settings" && <section className="page-intro"><span className="eyebrow">PREFERENCES</span><h1>App <em>Settings</em></h1><p>Personalise LARP and manage local data.</p>
            <div className="setting-row"><div><b>Roblox launch</b><span>Uses the official roblox:// protocol handler installed on your PC.</span></div><button className="secondary-button" onClick={launchRoblox}><Gamepad2 size={14} /> Test launch</button></div>
            <div className="setting-row"><div><b>Selected performance preset</b><span>{preset}</span></div><span className="preset-tag">SAVED LOCALLY</span></div>
            <div className="setting-row"><div><b>Accent theme</b><span>Choose the LARP highlight colour.</span></div><select className="theme-select" value={theme} onChange={(e) => setTheme(e.target.value)}><option value="violet">Violet</option><option value="solana">Solana</option><option value="bitcoin">Bitcoin</option><option value="rose">Rose</option></select></div>
            <div className="setting-row"><div><b>FFlags profiles</b><span>{profiles.length} local profile(s).</span></div><button className="secondary-button" onClick={() => setPage("FFlags")}><SlidersHorizontal size={14} /> Manage profiles</button></div>
            <div className="setting-row"><div><b>Refresh system telemetry</b><span>CPU and RAM readings update every 2.5 seconds in the desktop app.</span></div><button className="secondary-button" onClick={() => window.location.reload()}><RefreshCw size={14} /> Refresh app</button></div>
            <div className="notice"><AlertTriangle size={18} /><div><b>Data and privacy</b><span>Profiles and preferences are stored locally in this app. No wallet connection, account login or remote analytics are implemented.</span></div></div>
          </section>}
        </div>
        <footer><span>© 2026 LARP Launcher</span><span><HardDrive size={12} /> Local-first · Rust + Tauri + React</span></footer>
      </section>
      {toast && <div className="toast"><Check size={15} /> {toast}</div>}
    </main>
  );
}
export default App;
