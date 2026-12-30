import { useState } from "react";
import {
  Activity, Gamepad2, Gauge, SlidersHorizontal, Settings, ShieldCheck,
  Zap, ChevronRight, CircleHelp, Cpu, MemoryStick, Monitor, Search
} from "lucide-react";

type Page = "Overview" | "FFlags" | "Performance" | "Settings";

const nav: { label: Page; icon: typeof Gamepad2 }[] = [
  { label: "Overview", icon: Gamepad2 },
  { label: "FFlags", icon: SlidersHorizontal },
  { label: "Performance", icon: Gauge },
  { label: "Settings", icon: Settings }
];

const presets = [
  { name: "Competitive", detail: "Prioritise responsiveness", tag: "LOW LATENCY" },
  { name: "Maximum FPS", detail: "Use supported performance options", tag: "PERFORMANCE" },
  { name: "Balanced", detail: "A practical everyday setup", tag: "DEFAULT" },
  { name: "Potato PC", detail: "Prefer lighter visual settings", tag: "LOW SPEC" },
  { name: "Custom", detail: "Your own configuration", tag: "PERSONAL" }
];

function App() {
  const [page, setPage] = useState<Page>("Overview");
  const [preset, setPreset] = useState("Balanced");
  const [robloxPath, setRobloxPath] = useState("Roblox client not detected");

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">L</div>
          <div><strong>LARP</strong><span>ROBLOX LAUNCHER</span></div>
        </div>
        <div className="side-label">WORKSPACE</div>
        <nav>
          {nav.map(({ label, icon: Icon }) => (
            <button key={label} className={page === label ? "nav-item active" : "nav-item"} onClick={() => setPage(label)}>
              <Icon size={17} /><span>{label}</span>{page === label && <i />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="status-dot" />
          <span>Launcher shell ready</span>
          <span className="version">v0.1.0</span>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">LARP <ChevronRight size={13} /> <span>{page}</span></div>
          <div className="top-actions"><span className="system-status"><i /> LOCAL APP</span><button className="icon-button" aria-label="Help"><CircleHelp size={17} /></button></div>
        </header>

        <div className="content">
          {page === "Overview" && <>
            <section className="welcome">
              <div>
                <div className="eyebrow"><span /> DESKTOP EXPERIENCE</div>
                <h1>Play smarter.<br /><em>Stay in control.</em></h1>
                <p>A cleaner way to launch Roblox and manage your setup.</p>
                <div className="welcome-actions">
                  <button className="primary-button" onClick={() => setRobloxPath("Roblox launch integration is being implemented.")}><Gamepad2 size={17} /> Launch Roblox <ChevronRight size={16} /></button>
                  <span className="muted-note">Launch integration coming next</span>
                </div>
              </div>
              <div className="orbit-art" aria-label="Crypto-inspired visual identity">
                <div className="orbit orbit-one" /><div className="orbit orbit-two" />
                <div className="coin coin-btc">₿</div><div className="coin coin-sol">◎</div><div className="coin coin-eth">◆</div>
                <div className="orbit-core">L</div>
              </div>
            </section>

            <div className="section-heading"><div><span className="eyebrow">YOUR SETUP</span><h2>Quick overview</h2></div><span className="subtle">LOCAL · PRIVATE</span></div>
            <div className="stat-grid">
              <article className="stat-card"><div className="stat-icon purple"><Activity size={18} /></div><span>FPS MONITOR</span><strong>—</strong><small>Waiting for game integration</small></article>
              <article className="stat-card"><div className="stat-icon blue"><Cpu size={18} /></div><span>CPU USAGE</span><strong>—</strong><small>Telemetry not connected</small></article>
              <article className="stat-card"><div className="stat-icon green"><MemoryStick size={18} /></div><span>MEMORY</span><strong>—</strong><small>Telemetry not connected</small></article>
              <article className="stat-card"><div className="stat-icon orange"><Monitor size={18} /></div><span>ROBLOX CLIENT</span><strong className="small-value">Not found</strong><small>Detection module pending</small></article>
            </div>

            <div className="lower-grid">
              <section className="panel-card">
                <div className="card-heading"><div><span className="eyebrow">PERFORMANCE</span><h3>Choose a preset</h3></div><Zap size={18} /></div>
                <div className="preset-list">{presets.map(item => <button key={item.name} onClick={() => setPreset(item.name)} className={preset === item.name ? "preset selected" : "preset"}><span className="preset-radio" /><span className="preset-copy"><b>{item.name}</b><small>{item.detail}</small></span><span className="preset-tag">{item.tag}</span></button>)}</div>
                <p className="footnote">Preset selection is a UI prototype; system changes are not applied yet.</p>
              </section>
              <section className="panel-card crypto-card">
                <div className="card-heading"><div><span className="eyebrow">VISUAL IDENTITY</span><h3>Built for your setup</h3></div><ShieldCheck size={18} /></div>
                <p>Crypto-inspired accents. Roblox-focused tools. No wallet connection, trading or token features.</p>
                <div className="crypto-row"><span className="crypto-badge btc">₿</span><div><b>Bitcoin</b><small>Iconic orange accent</small></div><span className="crypto-badge sol">◎</span><div><b>Solana</b><small>Gradient accent</small></div></div>
                <div className="crypto-row"><span className="crypto-badge eth">◆</span><div><b>Ethereum</b><small>Minimal geometric mark</small></div><span className="crypto-badge larp">L</span><div><b>LARP</b><small>Our own identity</small></div></div>
              </section>
            </div>
          </>}

          {page === "FFlags" && <section className="page-intro"><span className="eyebrow">CONFIGURATION MANAGER</span><h1>FFlags <em>Manager</em></h1><p>Manage supported Roblox configuration profiles with validation, backups and restore points.</p><div className="notice"><ShieldCheck size={18} /><div><b>Compatibility first</b><span>Only currently supported and permitted settings will be exposed. Unknown flags will be marked, not blindly applied.</span></div></div><div className="empty-state"><SlidersHorizontal size={26} /><b>FFlags engine is not connected yet</b><span>The UI is ready for the Rust configuration module.</span></div></section>}

          {page === "Performance" && <section className="page-intro"><span className="eyebrow">SYSTEM INSIGHTS</span><h1>Performance <em>Center</em></h1><p>Understand your system and compare supported settings before and after a session.</p><div className="metric-grid"><div className="metric"><Cpu /><b>CPU</b><strong>—</strong><small>Waiting for native telemetry</small></div><div className="metric"><MemoryStick /><b>RAM</b><strong>—</strong><small>Waiting for native telemetry</small></div><div className="metric"><Monitor /><b>GPU</b><strong>—</strong><small>Hardware support required</small></div><div className="metric"><Activity /><b>FPS</b><strong>—</strong><small>Game overlay integration pending</small></div></div><div className="notice"><ShieldCheck size={18} /><div><b>Safe by design</b><span>No disabling Defender, no killing critical processes and no unsupported registry tweaks.</span></div></div></section>}

          {page === "Settings" && <section className="page-intro"><span className="eyebrow">PREFERENCES</span><h1>App <em>Settings</em></h1><p>Personalise LARP and prepare the local Roblox client integration.</p><div className="setting-row"><div><b>Roblox installation</b><span>{robloxPath}</span></div><button className="secondary-button" onClick={() => setRobloxPath("Automatic detection will be added in the native module.")}>Detect client</button></div><div className="setting-row"><div><b>Selected performance preset</b><span>{preset}</span></div><span className="preset-tag">LOCAL UI</span></div><div className="setting-row"><div><b>Theme</b><span>Dark graphite · violet accent</span></div><span className="preset-tag">DEFAULT</span></div></section>}
        </div>
        <footer><span>© 2026 LARP Launcher</span><span><Search size={12} /> Built with Rust, Tauri & React</span></footer>
      </section>
    </main>
  );
}

export default App;
