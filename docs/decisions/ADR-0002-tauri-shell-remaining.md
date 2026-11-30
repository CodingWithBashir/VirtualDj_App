# ADR-0002 — Tauri desktop shell is remaining work

Status: accepted (partially superseded by ADR-0006 — Linux desktop shipping now uses the system-WebKitGTK shell; Tauri remains the native-audio milestone) · Date: 2026-11-27

## Context
`rustc`/`cargo` and the Tauri CLI are unavailable in the build environment; installers cannot be
produced or tested here.

## Decision
Ship the complete web-engine build plus a documented, typed IPC contract. `src-tauri/` stays a
documented placeholder. Do not claim installable desktop artifacts.

## Consequences
+ Honest deliverable; clear boundary for the native milestone (shell, window controls, installers).
− Desktop packaging, native menus, tray, auto-update: all explicitly remaining.
