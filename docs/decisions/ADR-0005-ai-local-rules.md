# ADR-0005 — AI assist is local-rules first, cloud opt-in later

Status: accepted · Date: 2026-11-27

## Context
DJ libraries are private. Cloud AI without explicit consent is unacceptable; "AI" claims must not
exceed what the code does.

## Decision
The AI DJ module is a deterministic local rules engine: Camelot harmonic compatibility + tempo
delta scoring over analysis already computed on-device. No network calls. Cloud features are
gated behind `settings.cloudConsent` (default off) and marked NOT STARTED.

## Consequences
+ Privacy by default; explainable suggestions; honest labeling (no "magic").
− No generative selection/energy prediction until a consented, documented provider exists.
