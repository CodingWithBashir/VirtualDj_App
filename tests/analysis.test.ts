import { describe, it, expect } from 'vitest'
import { computePeaks, computeLoudness, estimateBpm, estimateKey, keyToCamelot } from '../src/engine/analysis'

/** Minimal AudioBuffer stand-in (analysis only reads sampleRate/duration/numberOfChannels/getChannelData). */
function fakeBuffer(samples: Float32Array, sampleRate = 44100, channels = 1): AudioBuffer {
  return {
    sampleRate, duration: samples.length / sampleRate, numberOfChannels: channels, length: samples.length,
    getChannelData: (c: number) => (c === 0 ? samples : channels > 1 ? samples : samples),
  } as unknown as AudioBuffer
}

describe('computePeaks', () => {
  it('finds peaks and normalizes bucket count', () => {
    const sr = 8000
    const data = new Float32Array(sr) // 1s
    data[4000] = 0.9
    const peaks = computePeaks(fakeBuffer(data, sr), 100)
    expect(peaks.length).toBe(100)
    expect(Math.max(...peaks)).toBeCloseTo(0.9, 1)
  })
  it('handles empty buffers', () => {
    const peaks = computePeaks(fakeBuffer(new Float32Array(1000), 8000), 10)
    expect(Math.max(...peaks)).toBe(0)
  })
})

describe('computeLoudness', () => {
  it('reports rms-based loudness, peak and energy', () => {
    const sr = 8000
    const data = new Float32Array(sr)
    for (let i = 0; i < sr; i++) data[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sr)
    const { loudness, peak, energy } = computeLoudness(fakeBuffer(data, sr))
    expect(peak).toBeGreaterThan(0.4)
    expect(loudness).toBeLessThan(0) // dBFS is negative
    expect(energy).toBeGreaterThan(0)
    expect(energy).toBeLessThanOrEqual(1)
  })
})

describe('estimateBpm', () => {
  // Click track: one impulse every beatPeriod seconds.
  function clickTrack(bpm: number, seconds = 12, sr = 44100): AudioBuffer {
    const n = sr * seconds
    const data = new Float32Array(n)
    const period = 60 / bpm
    for (let t = 0; t < seconds; t += period) data[Math.round(t * sr)] = 1
    return fakeBuffer(data, sr)
  }
  it('detects ~120 BPM from a click track', () => {
    const { bpm, confidence } = estimateBpm(clickTrack(120))
    expect(bpm).not.toBeNull()
    expect(Math.abs((bpm as number) - 120)).toBeLessThan(4)
    expect(confidence).toBeGreaterThan(0)
  })
  it('detects ~90 BPM (within lag quantization)', () => {
    const { bpm } = estimateBpm(clickTrack(90))
    expect(bpm).not.toBeNull()
    expect(Math.abs((bpm as number) - 90)).toBeLessThan(4)
  })
  it('folds >180 BPM down into range', () => {
    const { bpm } = estimateBpm(clickTrack(160))
    expect(bpm).not.toBeNull()
    expect(bpm as number).toBeGreaterThanOrEqual(60)
    expect(bpm as number).toBeLessThanOrEqual(180)
  })
  it('returns null for silent/too-short audio', () => {
    expect(estimateBpm(fakeBuffer(new Float32Array(44100 * 1)))).toMatchObject({ bpm: null })
  })
})

describe('estimateKey', () => {
  it('identifies C major from a C-major triad sines mix', () => {
    const sr = 8000
    const seconds = 8
    const data = new Float32Array(sr * seconds)
    const freqs: [number, number][] = [[261.63, 0.5], [329.63, 0.25], [392.0, 0.25]] // C4, E4, G4
    for (let i = 0; i < data.length; i++) {
      let v = 0
      for (const [f, a] of freqs) v += a * Math.sin((2 * Math.PI * f * i) / sr)
      data[i] = v * 0.6
    }
    const { key, confidence } = estimateKey(fakeBuffer(data, sr))
    expect(key).toBe('CM')
    expect(confidence).toBeGreaterThan(0)
  })
  it('returns null key for silence (too few samples)', () => {
    expect(estimateKey(fakeBuffer(new Float32Array(100)))).toMatchObject({ key: null })
  })
})

describe('keyToCamelot', () => {
  it('maps majors to correct Camelot codes', () => {
    expect(keyToCamelot('CM')).toBe('8B')
    expect(keyToCamelot('AM')).toBe('11B')
    expect(keyToCamelot('C#M')).toBe('3B')
    expect(keyToCamelot('EM')).toBe('12B')
    expect(keyToCamelot('GM')).toBe('9B')
    expect(keyToCamelot('BM')).toBe('1B')
  })
  it('maps minor keys via the RELATIVE major (regression: suffix flip bug)', () => {
    expect(keyToCamelot('Am')).toBe('8A') // was wrongly 11A before the fix
    expect(keyToCamelot('Cm')).toBe('5A')
    expect(keyToCamelot('C#m')).toBe('12A')
    expect(keyToCamelot('Em')).toBe('9A')
    expect(keyToCamelot('F#m')).toBe('11A')
    expect(keyToCamelot('Bm')).toBe('10A')
  })
  it('handles unknown and null keys', () => {
    expect(keyToCamelot(null)).toBe('—')
    expect(keyToCamelot('Xm')).toBe('—')
    expect(keyToCamelot('')).toBe('—')
  })
})
