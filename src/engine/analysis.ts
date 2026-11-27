// Real audio analysis: peaks, BPM estimate (onset autocorrelation), key estimate (chroma), loudness.
// All results are estimates with confidence — never presented as ground truth.
export function computePeaks(buffer: AudioBuffer, buckets = 1200): Float32Array {
  const ch0 = buffer.getChannelData(0)
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : ch0
  const block = Math.max(1, Math.floor(ch0.length / buckets))
  const peaks = new Float32Array(buckets)
  for (let i = 0; i < buckets; i++) {
    let max = 0
    const start = i * block
    for (let j = 0; j < block; j += 16) {
      const v = Math.max(Math.abs(ch0[start + j] || 0), Math.abs(ch1[start + j] || 0))
      if (v > max) max = v
    }
    peaks[i] = max
  }
  return peaks
}
export function computeLoudness(buffer: AudioBuffer): { loudness: number; peak: number; energy: number } {
  const ch0 = buffer.getChannelData(0)
  let sumSq = 0, peak = 0
  for (let i = 0; i < ch0.length; i += 64) {
    const v = ch0[i]; sumSq += v * v
    const a = Math.abs(v); if (a > peak) peak = a
  }
  const rms = Math.sqrt(sumSq / Math.max(1, Math.floor(ch0.length / 64)))
  return { loudness: 20 * Math.log10(rms + 1e-9), peak, energy: Math.min(1, rms * 4) }
}
/** Onset envelope via spectral-flux approximation on mono mix, then autocorrelation for tempo. */
export function estimateBpm(buffer: AudioBuffer): { bpm: number | null; confidence: number; beatTimes: number[]; firstBeat: number } {
  const sr = buffer.sampleRate
  const ch0 = buffer.getChannelData(0)
  const hop = Math.floor(sr * 0.02) // 20ms frames
  const frames = Math.floor(ch0.length / hop)
  if (frames < 100) return { bpm: null, confidence: 0, beatTimes: [], firstBeat: 0 }
  const onset = new Float32Array(frames)
  let prev = 0
  for (let f = 0; f < frames; f++) {
    let e = 0
    const s = f * hop
    for (let j = 0; j < hop; j += 8) { const v = ch0[s + j] || 0; e += v * v }
    onset[f] = Math.max(0, e - prev); prev = e
  }
  // autocorrelation over 60–180 BPM lag range (frames at 20ms => lag 16..50)
  let bestLag = 0, bestVal = -Infinity
  for (let lag = 16; lag <= 50; lag++) {
    let c = 0
    for (let f = 0; f < frames - lag; f++) c += onset[f] * onset[f + lag]
    if (c > bestVal) { bestVal = c; bestLag = lag }
  }
  if (!bestLag) return { bpm: null, confidence: 0, beatTimes: [], firstBeat: 0 }
  const periodSec = bestLag * 0.02
  let bpm = 60 / periodSec
  while (bpm > 180) bpm /= 2
  while (bpm < 60) bpm *= 2
  const confidence = Math.min(0.95, Math.max(0.1, bestVal / (frames * 0.01 + 1e-9) / 10))
  const beatTimes: number[] = []
  for (let t = 0; t < buffer.duration; t += periodSec) beatTimes.push(t)
  return { bpm: Math.round(bpm * 10) / 10, confidence: Math.round(confidence * 100) / 100, beatTimes, firstBeat: 0 }
}
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
/** Chroma via Goertzel on downsampled mono; Krumhansl-Schmuckler key profiles. */
export function estimateKey(buffer: AudioBuffer): { key: string | null; confidence: number } {
  const sr = buffer.sampleRate
  const ch0 = buffer.getChannelData(0)
  const step = Math.max(1, Math.floor(sr / 8000))
  const n = Math.floor(ch0.length / step)
  if (n < 8000) return { key: null, confidence: 0 }
  const chroma = new Float32Array(12)
  const win = 4096
  for (let start = 0; start + win < n; start += win * 2) {
    for (let pc = 0; pc < 12; pc++) {
      // map pitch class to a representative frequency (C4..B4)
      const midi = 60 + pc
      const freq = 440 * Math.pow(2, (midi - 69) / 12)
      const w = 2 * Math.PI * freq / 8000
      let re = 0, im = 0
      for (let i = 0; i < win; i++) {
        const v = ch0[(start + i) * step] || 0
        re += v * Math.cos(w * i); im -= v * Math.sin(w * i)
      }
      chroma[pc] += Math.sqrt(re * re + im * im)
    }
  }
  const major = [6.35, 2.23, 1.28, -0.76, 3.53, 2.54, 1.94, 0.75, -1.52, 1.67, 2.48, 1.92]
  const minor = [6.33, 2.68, 1.57, 1.88, 0.69, 3.98, 1.05, -0.29, 2.69, 1.53, -0.48, 1.09]
  let best = -Infinity, bestKey: string | null = null
  for (let r = 0; r < 12; r++) {
    let maj = 0, min = 0
    for (let i = 0; i < 12; i++) { maj += chroma[(r + i) % 12] * major[i]; min += chroma[(r + i) % 12] * minor[i] }
    if (maj > best) { best = maj; bestKey = `${NOTE_NAMES[r]}M` }
    if (min > best) { best = min; bestKey = `${NOTE_NAMES[r]}m` }
  }
  return { key: bestKey, confidence: 0.5 }
}
/** Camelot codes (Open Key notation). Majors: C=8B, Db=3B, D=10B, Eb=5B, E=12B, F=7B, Gb=2B, G=9B, Ab=4B, A=11B, Bb=6B, B=1B.
 *  Minors use the relative major's number with the A suffix: Am=8A, Cm=5A, etc. */
export function keyToCamelot(key: string | null): string {
  if (!key) return '—'
  const majorMap: Record<string, string> = { C: '8B', 'C#': '3B', 'DB': '3B', D: '10B', 'D#': '5B', 'EB': '5B', E: '12B', F: '7B', 'F#': '2B', 'GB': '2B', G: '9B', 'G#': '4B', 'AB': '4B', A: '11B', 'A#': '6B', 'BB': '6B', B: '1B' }
  const minorMap: Record<string, string> = { C: '5A', 'C#': '12A', 'DB': '12A', D: '7A', 'D#': '2A', 'EB': '2A', E: '9A', F: '4A', 'F#': '11A', 'GB': '11A', G: '6A', 'G#': '1A', 'AB': '1A', A: '8A', 'A#': '3A', 'BB': '3A', B: '10A' }
  const isMinor = key.endsWith('m')
  const root = key.replace(/m$/i, '').toUpperCase()
  return (isMinor ? minorMap[root] : majorMap[root]) || '—'
}
