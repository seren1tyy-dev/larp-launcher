# LARP Launcher

A crypto-inspired, local-first Roblox desktop launcher built with **Rust + Tauri + React + TypeScript**.

## Current features (v0.2.0)

- Premium dark dashboard with Bitcoin, Solana, Ethereum and LARP visual accents.
- Launch request through the official `roblox://` protocol handler.
- Native CPU and RAM telemetry in the desktop build.
- Local FFlags profile manager: add, remove, enable/disable, search, import and export JSON entries.
- Five selectable performance presets: Competitive, Maximum FPS, Balanced, Potato PC and Custom.
- Accent themes: Violet, Solana, Bitcoin and Rose.
- GitHub Actions frontend and Rust checks, plus a Windows installer workflow.

## Important compatibility notes

Roblox controls which client flags are accepted. LARP currently organises and exports local JSON profiles; it does **not** inject flags into Roblox or claim that arbitrary flags are supported. FPS telemetry is not currently available from a supported Roblox API, so the FPS tile intentionally remains unavailable. Performance presets currently save a user preference and do not apply undocumented Windows tweaks.

The Roblox launch command opens the official protocol handler. Roblox must already be installed and its protocol handler registered.

## Development

Prerequisites: Node.js 22+, Rust stable, and the Tauri v2 Windows prerequisites.

```bash
npm install
npm run tauri:dev
```

Frontend checks:

```bash
npm run typecheck
npm run build
```

Windows installer builds can be started from the **Windows Build** workflow in GitHub Actions or by pushing a `v*` tag.

## Privacy

Profiles and preferences are stored locally in the app's browser storage. LARP does not connect crypto wallets, trade tokens, or send profile contents to a remote service.
