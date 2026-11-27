import { defineStore } from 'pinia'
import { AudioEngine } from '../engine/audioEngine'
import type { DeckId, DeckState, Track } from '../types'
import { DECK_IDS } from '../types'
import { useLibraryStore } from './library'

export const useEngineStore = defineStore('engine', {
  state: () => ({
    engine: null as AudioEngine | null,
    decks: {} as Record<DeckId, DeckState>,
    masterLevel: 0, masterPeak: 0,
    crossfader: 0, masterVolume: 0.9, muted: false, limiter: true,
    toasts: [] as { id: number; message: string; kind: 'info' | 'error' | 'success' }[],
    ready: false,
  }),
  actions: {
    init() {
      if (this.engine) return
      const engine = new AudioEngine({
        onDeckState: (d) => { this.decks[d.deckId] = d },
        onLevel: (id, level, peak) => { const d = this.decks[id]; if (d) { d.level = level; d.peak = peak } },
        onMasterLevel: (l, p) => { this.masterLevel = l; this.masterPeak = p },
        onError: (m) => this.toast(m, 'error'),
      })
      this.engine = engine
      for (const id of DECK_IDS) this.decks[id] = engine.getState(id)
      this.ready = true
    },
    toast(message: string, kind: 'info' | 'error' | 'success' = 'info') {
      const id = Date.now() + Math.random()
      this.toasts.push({ id, message, kind })
      setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id) }, 5000)
    },
    dismissToast(id: number) { this.toasts = this.toasts.filter(t => t.id !== id) },
    async loadTrack(deckId: DeckId, track: Track) {
      this.init()
      const lib = useLibraryStore()
      const buffer = await lib.getBuffer(track)
      if (!buffer) { this.toast(`Track file unavailable: ${track.title}. Re-import the file.`, 'error'); return }
      const ctx = this.engine!.ensureContext()
      const audioBuffer = await ctx.decodeAudioData(buffer.slice(0))
      await this.engine!.loadTrack(deckId, audioBuffer, track.id, track.bpm, track.musicalKey)
      this.toast(`Loaded "${track.title}" into Deck ${deckId}`, 'success')
    },
    play(id: DeckId) { this.init(); this.engine!.play(id) },
    pause(id: DeckId) { this.engine?.pause(id) },
    toggle(id: DeckId) { this.init(); this.engine!.toggle(id) },
    stop(id: DeckId) { this.engine?.stop(id) },
    cue(id: DeckId) { this.engine?.cue(id) },
    seek(id: DeckId, t: number) { this.engine?.seek(id, t) },
    setPitch(id: DeckId, pct: number) { this.engine?.setPitch(id, pct) },
    pitchBend(id: DeckId, d: number) { this.engine?.pitchBend(id, d) },
    sync(id: DeckId, other: DeckId) {
      const target = this.decks[other]?.bpmCurrent
      if (target) this.engine?.syncTo(id, target)
    },
    setGain(id: DeckId, v: number) { this.engine?.setGain(id, v) },
    setChannelVolume(id: DeckId, v: number) { this.engine?.setChannelVolume(id, v) },
    setEq(id: DeckId, band: 'eqLow' | 'eqMid' | 'eqHigh', db: number) { this.engine?.setEq(id, band, db) },
    setFilter(id: DeckId, v: number) { this.engine?.setFilter(id, v) },
    setLoop(id: DeckId, beats: number) { this.engine?.setLoop(id, beats) },
    clearLoop(id: DeckId) { this.engine?.clearLoop(id) },
    setHotCue(id: DeckId, idx: number, t: number | null) { this.engine?.setHotCue(id, idx, t) },
    setCrossfader(v: number) { const c = Math.max(-1, Math.min(1, v)); this.crossfader = c; this.engine?.setCrossfader(c) },
    setMasterVolume(v: number) { this.masterVolume = v; this.engine?.setMasterVolume(v) },
    setMuted(m: boolean) { this.muted = m; this.engine?.setMuted(m) },
    setLimiter(on: boolean) { this.limiter = on; this.engine?.setLimiter(on) },
  },
})
