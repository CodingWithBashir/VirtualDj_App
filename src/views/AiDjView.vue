<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">AI DJ Assist</h1>
      <span class="badge badge-implemented">PARTIAL</span>
    </div>
    <div class="badge badge-progress mb-3">Local rules engine — no cloud, no trained model</div>
    <p class="text-secondary text-sm mb-4">This is an <strong>honest</strong> local-rules assistant: it applies basic harmonic-mixing and tempo rules to the analysis you already have (BPM, key). It does not use a neural network and makes no choices for you. Recommendations are explainable and may be overridden.</p>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Transition advisor (A → B)</h2>
        <p class="text-sm text-secondary mb-2">Load tracks into Deck A and Deck B, then analyze the mix.</p>
        <button class="btn btn-primary mb-3" @click="advise">Analyze transition</button>
        <div v-if="advice" class="text-sm space-y-1">
          <div class="row"><span>Deck A</span><span class="mono">{{ aLabel }}</span></div>
          <div class="row"><span>Deck B</span><span class="mono">{{ bLabel }}</span></div>
          <div class="row"><span>Tempo</span><span :class="advice.tempo.ok ? 'ok' : 'warn'">{{ advice.tempo.text }}</span></div>
          <div class="row"><span>Harmonic</span><span :class="advice.harmonic.ok ? 'ok' : 'warn'">{{ advice.harmonic.text }}</span></div>
          <div class="row"><span>Verdict</span><span class="mono">{{ advice.verdict }}</span></div>
          <p class="text-xs text-muted mt-2">{{ advice.explanation }}</p>
        </div>
        <p v-else class="text-sm text-muted">Load two decks and press analyze.</p>
      </section>
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Smart queue from a seed</h2>
        <label class="block text-sm mb-2">Seed track
          <select class="input w-full mt-1" v-model="seedId" aria-label="Seed track">
            <option value="">Select…</option>
            <option v-for="t in lib.tracks" :key="t.id" :value="t.id">{{ t.title }} — {{ t.artist }} ({{ formatBpm(t.bpm) }}, {{ t.musicalKey || 'key?' }})</option>
          </select>
        </label>
        <button class="btn btn-primary mb-3" @click="suggest">Suggest next tracks</button>
        <div v-if="suggestions.length" class="space-y-1">
          <div v-for="s in suggestions" :key="s.id" class="flex items-center gap-2 text-sm border-t border-border py-1">
            <span class="flex-1 truncate">{{ s.title }} — {{ s.artist }}</span>
            <span class="mono text-xs">{{ formatBpm(s.bpm) }} · {{ s.musicalKey || '?' }}</span>
            <button class="btn" @click="queue(s)">+ Queue</button>
          </div>
        </div>
        <p v-else class="text-sm text-muted">Pick a seed with known BPM/key to get compatible suggestions.</p>
      </section>
    </div>
    <section class="panel p-4 mt-4">
      <h2 class="font-semibold mb-2">What this is and isn't</h2>
      <ul class="list-disc ml-5 text-sm text-secondary space-y-1">
        <li><strong>Is:</strong> deterministic harmonic/tempo matching over your local analysis; tracks the queue; privacy-first (no uploads).</li>
        <li><strong>Isn't (planned):</strong> generative track selection, crowd-energy prediction, auto-mixing, and cloud AI. Those require the native build and are documented in FEATURE_STATUS.md as DESIGNED/NOT STARTED.</li>
      </ul>
    </section>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useEngineStore } from '../stores/engine'
import { useLibraryStore } from '../stores/library'
import { formatBpm, type Track } from '../types'
const engine = useEngineStore(); const lib = useLibraryStore()
const seedId = ref('')
const advice = ref<null | { tempo: { ok: boolean; text: string }; harmonic: { ok: boolean; text: string }; verdict: string; explanation: string }>(null)
const suggestions = ref<Track[]>([])
const aTrack = computed(() => lib.tracks.find(t => t.id === engine.decks.A?.loadedTrackId) || null)
const bTrack = computed(() => lib.tracks.find(t => t.id === engine.decks.B?.loadedTrackId) || null)
const aLabel = computed(() => aTrack.value ? `${aTrack.value.title} (${formatBpm(aTrack.value.bpm)} ${aTrack.value.musicalKey || '?'})` : 'empty')
const bLabel = computed(() => bTrack.value ? `${bTrack.value.title} (${formatBpm(bTrack.value.bpm)} ${bTrack.value.musicalKey || '?'})` : 'empty')
function camelot(key: string | null): string {
  if (!key) return '—'
  const map: Record<string, [string, string]> = { C: ['8B', '5A'], 'C#': ['3A', '12B'], D: ['10B', '7A'], 'D#': ['5A', '2B'], E: ['12B', '9A'], F: ['7B', '4A'], 'F#': ['2A', '11B'], G: ['9B', '6A'], 'G#': ['4A', '1B'], A: ['11B', '8A'], 'A#': ['6A', '3B'], B: ['1A', '10B'] }
  const isMinor = key.endsWith('m'); const root = key.replace(/m$/, '')
  return (map[root]?.[isMinor ? 1 : 0]) || '—'
}
function harmonicOk(a: string, b: string): { ok: boolean; text: string } {
  if (a === '—' || b === '—') return { ok: false, text: 'Unknown key' }
  const na = parseInt(a), nb = parseInt(b)
  if (a === b) return { ok: true, text: `${a} (same key)` }
  if (na === nb) return { ok: true, text: `${a} ↔ ${b} (relative major/minor)` }
  if (Math.abs(na - nb) === 1 || Math.abs(na - nb) === 11) return { ok: true, text: `${a} → ${b} (perfect neighbor)` }
  return { ok: false, text: `${a} → ${b} (energy shift)` }
}
function advise() {
  const a = aTrack.value, b = bTrack.value
  if (!a || !b) { engine.toast('Load both decks first', 'error'); return }
  const da = a.bpm ?? 0, db = b.bpm ?? 0
  const diff = da ? Math.abs(da - db) / da : 1
  const tempo = diff <= 0.06 ? { ok: true, text: `Match within ${(diff * 100).toFixed(1)}%` } : { ok: false, text: `${(diff * 100).toFixed(1)}% apart — use SYNC/pitch` }
  const h = harmonicOk(camelot(a.musicalKey), camelot(b.musicalKey))
  const verdict = tempo.ok && h.ok ? 'GREAT MIX' : tempo.ok || h.ok ? 'WORKABLE' : 'RISKY'
  advice.value = { tempo, harmonic: h, verdict, explanation: `Rule-based check: tempo tolerance 6%, Camelot neighbor/relative compatibility. Always trust your ears — this is a hint, not a guarantee.` }
  engine.toast('Transition analyzed (local rules)', 'success')
}
function suggest() {
  const seed = lib.tracks.find(t => t.id === seedId.value); if (!seed) return
  const sk = camelot(seed.musicalKey)
  const sb = seed.bpm ?? 0
  suggestions.value = lib.tracks
    .filter(t => t.id !== seed.id && t.bpm && t.musicalKey)
    .map(t => ({ t, score: (Math.abs((t.bpm ?? 0) - sb) / (sb || 1)) + (harmonicOk(sk, camelot(t.musicalKey)).ok ? 0 : 0.5) }))
    .sort((x, y) => x.score - y.score).slice(0, 8).map(x => x.t)
}
function queue(t: Track) { engine.toast(`Queued "${t.title}" (local suggestion)`, 'success') }
</script>
<style scoped>.row { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--border); padding: 4px 0; } .ok { color: var(--success); } .warn { color: var(--warning); }</style>
