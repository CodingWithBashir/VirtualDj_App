// NEXDJ shared types — mirrors the Rust IPC contract (see AUDIO_ENGINE.md / DATA_MODEL.md)
export type DeckId = 'A' | 'B' | 'C' | 'D'
export type PlaybackState = 'stopped' | 'playing' | 'paused' | 'loading' | 'error'
export type AnalysisStatus = 'none' | 'queued' | 'analyzing' | 'done' | 'error'
export type FeatureStatus = 'NOT STARTED' | 'DESIGNED' | 'IN DEVELOPMENT' | 'IMPLEMENTED' | 'TESTED' | 'BLOCKED' | 'DEFERRED'

export interface Track {
  id: string; filePath: string; fileName: string; fileSize: number
  title: string; artist: string; album: string; albumArtist: string; genre: string
  year: number | null; trackNumber: number | null; duration: number
  bpm: number | null; bpmConfidence: number | null; musicalKey: string | null
  keyConfidence: number | null; rating: number; comments: string
  codec: string; bitrate: number | null; sampleRate: number | null; channels: number | null
  loudness: number | null; peak: number | null; energy: number | null
  dateAdded: number; dateLastPlayed: number | null; playCount: number
  analysisStatus: AnalysisStatus; availability: 'available' | 'missing' | 'unavailable'
  userTags: string[]; createdAt: number; updatedAt: number
  buffer?: ArrayBuffer // persisted in IndexedDB; stripped from list views
  peaks?: Float32Array // cached waveform peaks (persisted)
  beatTimes?: number[]; firstBeat?: number
}
export interface CuePoint { id: string; trackId: string; position: number; label: string; color: string; kind: 'cue' | 'hotcue' | 'loop' | 'intro' | 'outro'; loopEnd?: number }
export interface Playlist { id: string; name: string; kind: 'manual' | 'smart' | 'favorites' | 'history' | 'queue'; trackIds: string[]; rules?: Record<string, unknown>; createdAt: number; updatedAt: number }
export interface PlayHistoryEntry { id: string; trackId: string; playedAt: number; durationPlayed: number; deckId: DeckId | null }
export interface DeckState {
  deckId: DeckId; loadedTrackId: string | null; playbackState: PlaybackState
  playhead: number; duration: number; bpmOriginal: number | null; bpmCurrent: number | null
  pitchPercent: number; musicalKey: string | null; keyLock: boolean; syncEnabled: boolean
  quantize: boolean; cuePosition: number; loop: { active: boolean; start: number; end: number; sizeBeats: number }
  hotCues: (number | null)[]; gain: number; channelVolume: number
  eqLow: number; eqMid: number; eqHigh: number; filter: number; filterMode: 'off' | 'lowpass' | 'highpass'
  outputRoute: string; analysisStatus: AnalysisStatus; errorState: string | null; level: number; peak: number
}
export interface MixerState { crossfader: number; crossfaderCurve: number; masterVolume: number; boothVolume: number; cueVolume: number; cueMix: number; limiter: boolean; muted: boolean }
export interface EffectDef { id: string; name: string; category: string; description: string; params: { key: string; label: string; min: number; max: number; value: number }[]; status: FeatureStatus }
export interface EffectInstance { id: string; effectId: string; enabled: boolean; params: Record<string, number> }
export interface SamplerPad { id: string; name: string; trackId: string | null; mode: 'oneshot' | 'loop'; gain: number; pitch: number; color: string }
export interface RecordingSession { id: string; startedAt: number; endedAt: number | null; duration: number; sizeBytes: number; format: string; status: 'recording' | 'finalized' | 'incomplete'; blobUrl?: string }
export interface MidiMapping { id: string; deviceId: string; control: string; action: string; mode: 'absolute' | 'relative'; invert: boolean; min: number; max: number }
export interface AppSettings {
  theme: 'dark' | 'light'; accent: string; density: 'compact' | 'comfortable'; fontScale: number
  waveformPalette: 'frequency' | 'mono' | 'high-contrast'; deckColors: Record<DeckId, string>
  reducedMotion: boolean; highContrast: boolean; startupBehavior: 'home' | 'performance' | 'last'
  language: string; confirmations: boolean; notifications: boolean; updateChannel: string
  audioDevice: string; headphoneDevice: string; sampleRate: number; bufferSize: number; limiter: boolean
  defaultDeckCount: number; waveformMode: string; jogMode: string; pitchRange: number
  scanFolders: string[]; autoScan: boolean; aiEnabled: boolean; aiProvider: 'local-rules' | 'none'
  cloudConsent: boolean; recordingFormat: string; recordingDestination: string
  shortcuts: Record<string, string>
}
export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark', accent: '#8B5CF6', density: 'comfortable', fontScale: 1,
  waveformPalette: 'frequency', deckColors: { A: '#8B5CF6', B: '#22C7E8', C: '#F59E0B', D: '#36B37E' },
  reducedMotion: false, highContrast: false, startupBehavior: 'home', language: 'en',
  confirmations: true, notifications: true, updateChannel: 'stable',
  audioDevice: 'default', headphoneDevice: 'default', sampleRate: 48000, bufferSize: 512, limiter: true,
  defaultDeckCount: 2, waveformMode: 'scrolling', jogMode: 'scratch', pitchRange: 8,
  scanFolders: [], autoScan: false, aiEnabled: true, aiProvider: 'local-rules', cloudConsent: false,
  recordingFormat: 'webm', recordingDestination: '', shortcuts: {},
}
export const DECK_IDS: DeckId[] = ['A', 'B', 'C', 'D']
export function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) sec = 0
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
export function formatBpm(bpm: number | null): string { return bpm ? bpm.toFixed(1) : '—' }
