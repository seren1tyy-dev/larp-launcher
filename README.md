# LARP Launcher

A crypto-inspired, local-first Roblox desktop launcher built with **Rust + Tauri + React + TypeScript**.

## Current features (v0.2.0)

- Premium dark dashboard with Bitcoin, Solana, Ethereum and LARP visual accents.
- Launch request through the official `roblox://` protocol handler.
- Native CPU and RAM telemetry in the desktop build.
- Local FFlags profile manager with an official Roblox client allowlist, native validation, apply-to-client and original-file restore (Windows).
- Five selectable performance presets: Competitive, Maximum FPS, Balanced, Potato PC and Custom.
- Reversible Windows power plan switch (Balanced / High performance), with restoration of the previously active plan.
- Accent themes: Violet, Solana, Bitcoin and Rose.
- GitHub Actions frontend and Rust checks, plus a Windows installer workflow.

## Downloads

Windows installers are built automatically by GitHub Actions on every push to `main` and on `v*` tags. Open **Actions → Windows Build → latest successful run → Artifacts → LARP-Launcher-Windows** to download the ZIP containing the NSIS `.exe` installer and MSI package. Workflow artifacts are temporary (14-day retention).

[Open Windows Build runs](https://github.com/seren1tyy-dev/larp-launcher/actions/workflows/windows-build.yml)

## Important compatibility notes

Roblox controls which client flags are accepted. LARP's Windows engine applies only the official local-client allowlist published by Roblox and validates each value's type. Unknown flags and type mismatches are rejected; there is no bypass or injection. Before the first apply, LARP backs up the existing `ClientAppSettings.json` (or records that no file existed), and the Restore action reinstates the original file. Roblox may change its allowlist at any time, so the embedded list must be updated when Roblox officially changes it. FPS telemetry is not currently available from a supported Roblox API, so the FPS tile intentionally remains unavailable. The five in-app performance presets are preferences; the separate Windows power control switches between built-in Balanced and High performance plans and saves the previous active plan for restoration.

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

## FFlags compatibility source

The embedded client allowlist follows Roblox's [official announcement](https://devforum.roblox.com/t/allowlist-for-local-client-configuration-via-fast-flags/3966569). Roblox states that only listed flags are recognised by the client and that the list may change. LARP does not attempt to modify Roblox Studio flags or circumvent client restrictions.

## Privacy

Profiles and preferences are stored locally in the app's browser storage. LARP does not connect crypto wallets, trade tokens, or send profile contents to a remote service.
