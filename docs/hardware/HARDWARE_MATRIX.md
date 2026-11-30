# NEXDJ Hardware Support Matrix (honest)

Nothing in this matrix is aspirational. "Tested" means exercised on real hardware in this
environment.

## Audio output

| Path | Status | Notes |
|---|---|---|
| Browser default output (Web Audio) | TESTED (Chromium-class) | The only output in this build |
| WebKitGTK system webview (Linux desktop shell) | TESTED* | Same Web Audio stack in the OS webview; *GUI itself not exercised headless — server/fallback layers unit-tested, on-hardware checklist in docs/testing |
| Output device enumeration | TESTED | Labels may be empty until user permission is granted |
| Output device selection | UNSUPPORTED (web) | Web Audio exposes no device picker — native shell required |
| ASIO (Windows) | UNSUPPORTED | Native milestone |
| CoreAudio + aggregate devices (macOS) | UNSUPPORTED | Native milestone |
| PipeWire/ALSA/JACK (Linux) | UNSUPPORTED | Evaluate at native milestone |
| Separate headphone/cue output | UNSUPPORTED (web) | Requires multi-output native audio |

## Controllers / MIDI

| Item | Status | Notes |
|---|---|---|
| Web MIDI detection (inputs) | TESTED* | Real detection where the browser supports Web MIDI (Chromium-class); *no physical controller was attached in this environment |
| MIDI learn / mapping | NOT IMPLEMENTED | `MidiMapping` schema typed; live binding designed |
| HID controllers | NOT IMPLEMENTED | |
| Officially tested devices | **none** | No device was physically tested; no claims made |
| Community profiles | N/A | Feature not implemented |

## Timecode / DVS

NOT IMPLEMENTED — designed for the native milestone (requires low-latency input monitoring).

## Reconnect / hot-plug

Device list refresh is manual (buttons in Hardware view). Automatic hot-plug handling is designed
for the native milestone.
