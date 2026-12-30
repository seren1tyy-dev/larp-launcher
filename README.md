# LARP Launcher

A modern Windows launcher for Roblox, built with **Rust + Tauri + React + TypeScript**.

LARP uses a dark, premium visual identity inspired by crypto ecosystems (Bitcoin, Solana, Ethereum) while remaining a Roblox launcher — not a wallet or trading app.

## Planned modules

- Roblox launch and installation detection
- FFlags profiles with validation, backups and restore
- Performance dashboard (FPS overlay where supported, CPU/RAM/GPU telemetry where available)
- Safe performance presets: Competitive, Maximum FPS, Balanced, Potato PC and Custom
- Settings, themes and update channel
- CI checks and Windows release builds

## Development

Prerequisites: Node.js LTS, Rust stable, and the Tauri v2 Windows prerequisites.

```bash
npm install
npm run tauri dev
```

## Safety and compatibility

LARP will only expose Roblox configuration options that are supported and permitted by the current Roblox client. Unsupported or obsolete flags must be clearly marked; the launcher must not promise guaranteed FPS gains or bypass Roblox protections.

Performance tools will avoid disabling security features, terminating critical processes, or applying undocumented system tweaks without explicit user consent.

## Status

Early scaffold. Features are added incrementally and are not considered complete until implemented and tested.
