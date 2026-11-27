# ADR-0003 — Pitch via playbackRate (no key-lock in web build)

Status: accepted · Date: 2026-11-27

## Context
Key-lock (time-stretch without pitch shift) needs a phase-vocoder/signature DSP not available in
Web Audio primitives.

## Decision
Pitch = `playbackRate`. Tempo and pitch move together, exactly like vinyl. UI states this plainly;
key-lock is BLOCKED (web) and planned for the native DSP stage.

## Consequences
+ Accurate, cheap, deterministic sync math; consistent with turntable behavior.
− Users cannot keep key while changing tempo in this build.
