# ADR-0001 — Web Audio engine first, native engine second

Status: accepted · Date: 2026-11-27

## Context
The product is a desktop DJ app, but the development environment provides no Rust toolchain.
Web Audio is production-grade for mixing (sample-accurate scheduling, biquads, compressor).

## Decision
Build the real DJ engine on Web Audio now, behind typed contracts (`src/types`) that mirror the
future Rust IPC surface. The Tauri/native shell becomes a later milestone that swaps transport,
not UI.

## Consequences
+ Real, testable mixing today; views never depend on native APIs.
− No ASIO/CoreAudio device selection, no separate cue output, no time-stretch key-lock in this build.
