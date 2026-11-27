# ADR-0004 — Recording captures the master bus via MediaRecorder

Status: accepted · Date: 2026-11-27

## Context
The engine already terminates at a `MediaStreamDestination` (record tap). MediaRecorder is the only
browser-native encoder; container support varies (WebM/Ogg common, WAV not offered natively).

## Decision
Record what the audience hears (post-master, post-limiter). Sessions are listed with duration/size
and downloadable. WAV/FLAC export and per-deck/stem routing are designed for the native build.

## Consequences
+ One-click, real recordings with zero extra dependencies.
− No lossless WAV in this build; format depends on browser encoder support (surfaced in UI).
