import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useEngineStore } from '../src/stores/engine'
import { DEFAULT_SETTINGS, DECK_IDS } from '../src/types'

describe('engine store (context-free state machine)', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('initializes four decks with safe defaults', () => {
    const e = useEngineStore()
    e.init()
    expect(e.ready).toBe(true)
    for (const id of DECK_IDS) {
      const d = e.decks[id]
      expect(d).toBeDefined()
      expect(d.playbackState).toBe('stopped')
      expect(d.loadedTrackId).toBeNull()
      expect(d.pitchPercent).toBe(0)
      expect(d.hotCues).toEqual([null, null, null, null])
    }
  })

  it('setPitch clamps to ±50 and updates effective BPM', () => {
    const e = useEngineStore(); e.init()
    e.decks.A.bpmOriginal = 128 // before first emit, decks entries are the live engine state
    e.setPitch('A', 6)
    expect(e.decks.A.pitchPercent).toBe(6)
    expect(e.decks.A.bpmCurrent).toBeCloseTo(128 * 1.06, 1)
    e.setPitch('A', 999)
    expect(e.decks.A.pitchPercent).toBe(50)
    e.setPitch('A', -999)
    expect(e.decks.A.pitchPercent).toBe(-50)
  })

  it('sync matches Deck B to Deck A via pitch offset', () => {
    const e = useEngineStore(); e.init()
    e.decks.A.bpmCurrent = 132
    e.decks.B.bpmOriginal = 120
    e.sync('B', 'A')
    expect(e.decks.B.pitchPercent).toBeCloseTo(10, 3)
    expect(e.decks.B.syncEnabled).toBe(true)
  })

  it('sync errors when the target deck has no BPM', () => {
    const e = useEngineStore(); e.init()
    e.decks.A.bpmCurrent = 128
    e.decks.C.bpmOriginal = null
    e.sync('C', 'A')
    expect(e.toasts.some(t => t.kind === 'error')).toBe(true)
  })

  it('setLoop derives sample-accurate bounds from BPM', () => {
    const e = useEngineStore(); e.init()
    const d = e.decks.D
    d.bpmCurrent = 120; d.duration = 300
    e.setLoop('D', 4)
    expect(d.loop.active).toBe(true)
    expect(d.loop.end - d.loop.start).toBeCloseTo(2, 5) // 4 beats @120bpm = 2s
    e.clearLoop('D')
    expect(d.loop.active).toBe(false)
  })

  it('setHotCue stores and clears cue positions', () => {
    const e = useEngineStore(); e.init()
    e.setHotCue('A', 0, 12.5)
    expect(e.decks.A.hotCues[0]).toBe(12.5)
    e.setHotCue('A', 0, null)
    expect(e.decks.A.hotCues[0]).toBeNull()
  })

  it('crossfader clamps to the -1..1 range', () => {
    const e = useEngineStore(); e.init()
    e.setCrossfader(5)
    expect(e.crossfader).toBe(1)
    e.setCrossfader(-5)
    expect(e.crossfader).toBe(-1)
  })

  it('muted defaults false and limiter follows settings default', () => {
    const e = useEngineStore(); e.init()
    expect(e.muted).toBe(false)
    expect(e.limiter).toBe(DEFAULT_SETTINGS.limiter)
  })

  it('toast pushes dismissible messages', () => {
    const e = useEngineStore(); e.init()
    e.toast('hello', 'success')
    expect(e.toasts[0].message).toBe('hello')
    e.dismissToast(e.toasts[0].id)
    expect(e.toasts.length).toBe(0)
  })
})
