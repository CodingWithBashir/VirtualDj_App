// NEXDJ Audio Engine — Web Audio implementation behind the native-engine interface.
// Architecture rule (spec §2): the UI never processes audio; it sends commands here.
// In the Tauri build this module is replaced 1:1 by Rust commands (see src-tauri/).
// Honest limits of this build: single output device (browser), pitch via playbackRate
// (no key-lock time-stretch), cue shares the master output. Documented in AUDIO_ENGINE.md.
import type { DeckId, DeckState, MixerState } from '../types'
import { DECK_IDS } from '../types'

export interface EngineEvents {
  onDeckState: (deck: DeckState) => void
  onLevel: (deckId: DeckId, level: number, peak: number) => void
  onMasterLevel: (level: number, peak: number) => void
  onError: (message: string) => void
}

class DeckNode {
  source: AudioBufferSourceNode | null = null
  gain: GainNode // deck gain
  eqLow: BiquadFilterNode; eqMid: BiquadFilterNode; eqHigh: BiquadFilterNode
  filter: BiquadFilterNode; fader: GainNode; analyser: AnalyserNode
  startedAt = 0; offset = 0; playing = false; raf = 0
  constructor(public ctx: BaseAudioContext) {
    this.gain = new GainNode(ctx)
    this.eqLow = new BiquadFilterNode(ctx); this.eqMid = new BiquadFilterNode(ctx); this.eqHigh = new BiquadFilterNode(ctx)
    this.filter = new BiquadFilterNode(ctx); this.fader = new GainNode(ctx); this.analyser = new AnalyserNode(ctx)
    this.eqLow.type = 'lowshelf'; this.eqLow.frequency.value = 200
    this.eqMid.type = 'peaking'; this.eqMid.frequency.value = 1000; this.eqMid.Q.value = 0.9
    this.eqHigh.type = 'highshelf'; this.eqHigh.frequency.value = 4000
    this.filter.type = 'lowpass'; this.filter.frequency.value = 20000
    this.analyser.fftSize = 256
    // source -> gain -> eqLow -> eqMid -> eqHigh -> filter -> fader -> analyser -> (out connected by engine)
    this.gain.connect(this.eqLow); this.eqLow.connect(this.eqMid); this.eqMid.connect(this.eqHigh)
    this.eqHigh.connect(this.filter); this.filter.connect(this.fader); this.fader.connect(this.analyser)
  }
  connectOut(dest: AudioNode) { this.analyser.connect(dest) }
}

export class AudioEngine {
  ctx: AudioContext | null = null
  master: GainNode | null = null
  masterAnalyser: AnalyserNode | null = null
  recordDest: MediaStreamAudioDestinationNode | null = null
  decks = new Map<DeckId, DeckNode>()
  buffers = new Map<DeckId, AudioBuffer>()
  states = new Map<DeckId, DeckState>()
  mixer: MixerState = { crossfader: 0, crossfaderCurve: 0.5, masterVolume: 0.9, boothVolume: 0.8, cueVolume: 0.8, cueMix: 0.5, limiter: true, muted: false }
  private events: EngineEvents
  private meterTimer: number | null = null
  private limiterNode: DynamicsCompressorNode | null = null
  private crossfaderGains = new Map<DeckId, GainNode>()

  constructor(events: EngineEvents) {
    this.events = events
    for (const id of DECK_IDS) {
      this.states.set(id, {
        deckId: id, loadedTrackId: null, playbackState: 'stopped', playhead: 0, duration: 0,
        bpmOriginal: null, bpmCurrent: null, pitchPercent: 0, musicalKey: null, keyLock: false,
        syncEnabled: false, quantize: true, cuePosition: 0,
        loop: { active: false, start: 0, end: 0, sizeBeats: 4 }, hotCues: [null, null, null, null],
        gain: 1, channelVolume: 0.9, eqLow: 0, eqMid: 0, eqHigh: 0, filter: 0, filterMode: 'off',
        outputRoute: 'master', analysisStatus: 'none', errorState: null, level: 0, peak: 0,
      })
    }
  }

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AC({ latencyHint: 'interactive' })
      this.master = this.ctx.createGain(); this.master.gain.value = this.mixer.masterVolume
      this.limiterNode = this.ctx.createDynamicsCompressor()
      this.limiterNode.threshold.value = -3; this.limiterNode.ratio.value = 12; this.limiterNode.attack.value = 0.003; this.limiterNode.release.value = 0.25
      this.masterAnalyser = this.ctx.createAnalyser(); this.masterAnalyser.fftSize = 256
      this.recordDest = this.ctx.createMediaStreamDestination()
      // master -> limiter -> analyser -> destination + record tap
      this.master.connect(this.limiterNode); this.limiterNode.connect(this.masterAnalyser)
      this.masterAnalyser.connect(this.ctx.destination); this.masterAnalyser.connect(this.recordDest)
      for (const id of DECK_IDS) {
        const node = new DeckNode(this.ctx)
        const xf = this.ctx.createGain()
        node.connectOut(xf); xf.connect(this.master)
        this.decks.set(id, node); this.crossfaderGains.set(id, xf)
      }
      this.applyCrossfader()
      this.startMeters()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  getState(id: DeckId): DeckState { return this.states.get(id)! }
  private emit(id: DeckId) { this.events.onDeckState({ ...this.states.get(id)! }) }

  async loadTrack(id: DeckId, buffer: AudioBuffer, trackId: string, bpm: number | null, key: string | null) {
    this.ensureContext()
    this.stopSource(id)
    this.buffers.set(id, buffer)
    const s = this.states.get(id)!
    s.loadedTrackId = trackId; s.duration = buffer.duration; s.playhead = 0
    s.bpmOriginal = bpm; s.bpmCurrent = bpm; s.musicalKey = key; s.playbackState = 'stopped'; s.errorState = null
    s.loop.active = false; s.hotCues = [null, null, null, null]
    this.emit(id)
  }

  play(id: DeckId) {
    const ctx = this.ensureContext()
    const buffer = this.buffers.get(id); const node = this.decks.get(id)!; const s = this.states.get(id)!
    if (!buffer) { this.events.onError(`Deck ${id}: no track loaded`); return }
    this.stopSource(id)
    const src = ctx.createBufferSource(); src.buffer = buffer
    src.playbackRate.value = 1 + s.pitchPercent / 100
    src.loop = s.loop.active
    if (s.loop.active) { src.loopStart = s.loop.start; src.loopEnd = s.loop.end }
    src.connect(node.gain)
    const startOffset = s.loop.active ? s.loop.start : s.playhead
    src.start(0, startOffset)
    node.source = src; node.startedAt = ctx.currentTime; node.offset = startOffset; node.playing = true
    s.playbackState = 'playing'
    src.onended = () => { if (node.playing && !s.loop.active) { s.playbackState = 'stopped'; s.playhead = 0; this.emit(id) } }
    this.emit(id)
  }
  pause(id: DeckId) {
    const s = this.states.get(id)!; const node = this.decks.get(id)!
    if (node.playing) { s.playhead = this.position(id); this.stopSource(id); s.playbackState = 'paused'; this.emit(id) }
  }
  toggle(id: DeckId) { this.getState(id).playbackState === 'playing' ? this.pause(id) : this.play(id) }
  stop(id: DeckId) { const s = this.states.get(id)!; this.stopSource(id); s.playbackState = 'stopped'; s.playhead = 0; this.emit(id) }
  private stopSource(id: DeckId) {
    const node = this.decks.get(id)!
    if (node.source) { try { node.source.onended = null; node.source.stop() } catch { /* already stopped */ } node.source.disconnect(); node.source = null }
    node.playing = false
  }
  position(id: DeckId): number {
    const s = this.states.get(id)!; const node = this.decks.get(id)!
    if (!node.playing || !this.ctx) return s.playhead
    const rate = 1 + s.pitchPercent / 100
    let pos = node.offset + (this.ctx.currentTime - node.startedAt) * rate
    if (s.loop.active && s.loop.end > s.loop.start) {
      const len = s.loop.end - s.loop.start
      pos = s.loop.start + ((pos - s.loop.start) % len)
    }
    return Math.min(pos, s.duration || pos)
  }
  seek(id: DeckId, t: number) {
    const s = this.states.get(id)!
    s.playhead = Math.max(0, Math.min(t, s.duration))
    if (s.playbackState === 'playing') this.play(id)
    this.emit(id)
  }
  cue(id: DeckId) {
    const s = this.states.get(id)!
    if (s.playbackState === 'playing') { s.cuePosition = s.playhead; this.pause(id); this.seek(id, s.cuePosition) }
    else this.seek(id, s.cuePosition)
  }
  setCue(id: DeckId, t: number) { const s = this.states.get(id)!; s.cuePosition = t; this.emit(id) }
  setPitch(id: DeckId, pct: number) {
    const s = this.states.get(id)!; s.pitchPercent = Math.max(-50, Math.min(50, pct))
    if (s.bpmOriginal) s.bpmCurrent = s.bpmOriginal * (1 + s.pitchPercent / 100)
    const node = this.decks.get(id)
    if (node?.source && this.ctx) {
      // re-anchor so pitch change doesn't jump
      s.playhead = this.position(id); node.offset = s.playhead; node.startedAt = this.ctx.currentTime
      node.source.playbackRate.setTargetAtTime(1 + s.pitchPercent / 100, this.ctx.currentTime, 0.03)
    }
    this.emit(id)
  }
  pitchBend(id: DeckId, delta: number) { this.setPitch(id, this.getState(id).pitchPercent + delta) }
  syncTo(id: DeckId, targetBpm: number) {
    const s = this.states.get(id)!
    if (!s.bpmOriginal || !targetBpm) { this.events.onError(`Deck ${id}: sync needs BPM on both decks`); return }
    this.setPitch(id, (targetBpm / s.bpmOriginal - 1) * 100)
    s.syncEnabled = true; this.emit(id)
  }
  setGain(id: DeckId, v: number) { const s = this.states.get(id)!; s.gain = v; const node = this.decks.get(id); if (node && this.ctx) node.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); this.emit(id) }
  setChannelVolume(id: DeckId, v: number) { const s = this.states.get(id)!; s.channelVolume = v; const node = this.decks.get(id); if (node && this.ctx) node.fader.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); this.emit(id) }
  setEq(id: DeckId, band: 'eqLow' | 'eqMid' | 'eqHigh', db: number) {
    const s = this.states.get(id)!; s[band] = db
    const node = this.decks.get(id)
    if (node && this.ctx) {
      const target = band === 'eqLow' ? node.eqLow : band === 'eqMid' ? node.eqMid : node.eqHigh
      target.gain.setTargetAtTime(db, this.ctx.currentTime, 0.02)
    }
    this.emit(id)
  }
  setFilter(id: DeckId, v: number) {
    const s = this.states.get(id)!; s.filter = v
    const node = this.decks.get(id)
    if (node && this.ctx) {
      if (v === 0) { node.filter.type = 'lowpass'; node.filter.frequency.setTargetAtTime(20000, this.ctx.currentTime, 0.02); s.filterMode = 'off' }
      else if (v > 0) { node.filter.type = 'highpass'; node.filter.frequency.setTargetAtTime(80 + v * 8000, this.ctx.currentTime, 0.02); s.filterMode = 'highpass' }
      else { node.filter.type = 'lowpass'; node.filter.frequency.setTargetAtTime(20000 + v * 19000, this.ctx.currentTime, 0.02); s.filterMode = 'lowpass' }
    } else if (v === 0) s.filterMode = 'off'
    else s.filterMode = v > 0 ? 'highpass' : 'lowpass'
    this.emit(id)
  }
  setLoop(id: DeckId, sizeBeats: number) {
    const s = this.states.get(id)!
    const bpm = s.bpmCurrent || 120
    const beatLen = 60 / bpm
    const start = s.playhead
    s.loop = { active: true, start, end: Math.min(s.duration, start + sizeBeats * beatLen), sizeBeats }
    if (s.playbackState === 'playing') this.play(id)
    this.emit(id)
  }
  clearLoop(id: DeckId) { const s = this.states.get(id)!; s.loop.active = false; if (s.playbackState === 'playing') this.play(id); this.emit(id) }
  setHotCue(id: DeckId, idx: number, t: number | null) { const s = this.states.get(id)!; s.hotCues[idx] = t; this.emit(id) }
  setCrossfader(v: number) { this.mixer.crossfader = Math.max(-1, Math.min(1, v)); this.applyCrossfader() }
  private applyCrossfader() {
    if (!this.ctx) return
    const x = this.mixer.crossfader // -1 (A) .. 1 (B); C/D follow channel faders
    const curve = this.mixer.crossfaderCurve
    const a = Math.pow((1 - x) / 2, 1 + curve), b = Math.pow((1 + x) / 2, 1 + curve)
    this.crossfaderGains.get('A')?.gain.setTargetAtTime(a, this.ctx.currentTime, 0.015)
    this.crossfaderGains.get('B')?.gain.setTargetAtTime(b, this.ctx.currentTime, 0.015)
    this.crossfaderGains.get('C')?.gain.setTargetAtTime(1, this.ctx.currentTime, 0.015)
    this.crossfaderGains.get('D')?.gain.setTargetAtTime(1, this.ctx.currentTime, 0.015)
  }
  setMasterVolume(v: number) { this.mixer.masterVolume = v; if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.mixer.muted ? 0 : v, this.ctx.currentTime, 0.02) }
  setMuted(m: boolean) { this.mixer.muted = m; this.setMasterVolume(this.mixer.masterVolume) }
  setLimiter(on: boolean) { this.mixer.limiter = on; if (this.limiterNode && this.master) { this.limiterNode.threshold.value = on ? -3 : 0; this.limiterNode.ratio.value = on ? 12 : 1 } }
  private startMeters() {
    const data = new Uint8Array(128)
    const tick = () => {
      if (!this.ctx) return
      for (const id of DECK_IDS) {
        const an = this.decks.get(id)!.analyser; an.getByteTimeDomainData(data)
        let peak = 0; for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i] - 128) / 128; if (v > peak) peak = v }
        const s = this.states.get(id)!; s.level = peak; s.peak = Math.max(peak, s.peak * 0.98)
        this.events.onLevel(id, peak, s.peak)
      }
      if (this.masterAnalyser) {
        this.masterAnalyser.getByteTimeDomainData(data)
        let peak = 0; for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i] - 128) / 128; if (v > peak) peak = v }
        this.events.onMasterLevel(peak, peak)
      }
      this.meterTimer = window.setTimeout(tick, 50)
    }
    tick()
  }
  getRecordStream(): MediaStream | null { this.ensureContext(); return this.recordDest!.stream }
  audioDevices(): Promise<MediaDeviceInfo[]> { return navigator.mediaDevices?.enumerateDevices().then(d => d.filter(x => x.kind === 'audiooutput')).catch(() => []) }
  dispose() { if (this.meterTimer) clearTimeout(this.meterTimer); for (const id of DECK_IDS) this.stopSource(id); void this.ctx?.close() }
}
