<template>
  <div class="p-4 h-full overflow-auto">
    <div class="flex items-center gap-3 mb-3">
      <h1 class="text-xl font-bold">Deck {{ deckId }}</h1>
      <span class="badge badge-implemented">IMPLEMENTED</span>
      <div class="flex gap-1 ml-3">
        <router-link v-for="t in tabs" :key="t.to" :to="t.to" class="btn" :class="{ 'btn-primary': active(t.to) }">{{ t.label }}</router-link>
      </div>
      <button class="btn ml-auto" @click="goBack">← Performance</button>
    </div>
    <DeckPanel :deck-id="deckId" />
    <section class="panel p-4 mt-3" v-if="sub === 'cues' || sub === 'loops'">
      <h2 class="font-semibold mb-2">{{ sub === 'cues' ? 'Cue points' : 'Loops' }}</h2>
      <p class="text-sm text-secondary mb-2">Set cues by playing the deck and pressing the buttons below; positions are read from the live playhead.</p>
      <div class="flex flex-wrap gap-2">
        <button v-for="i in 8" :key="i" class="btn" @click="setHot(deckId, i - 1)" :class="{ 'btn-primary': deck.hotCues[i - 1] != null }">
          HOT {{ i }} <span class="mono text-xs">{{ deck.hotCues[i - 1] != null ? formatTime(deck.hotCues[i - 1] as number) : '—' }}</span>
        </button>
      </div>
      <div class="flex gap-2 mt-3">
        <button class="btn" @click="engine.setLoop(deckId, 1)">LOOP 1</button>
        <button class="btn" @click="engine.setLoop(deckId, 2)">LOOP 2</button>
        <button class="btn" @click="engine.setLoop(deckId, 4)">LOOP 4</button>
        <button class="btn" @click="engine.setLoop(deckId, 8)">LOOP 8</button>
        <button class="btn btn-danger" @click="engine.clearLoop(deckId)">LOOP OFF</button>
        <span class="text-sm self-center mono" v-if="deck.loop.active">{{ formatTime(deck.loop.start) }}–{{ formatTime(deck.loop.end) }}</span>
      </div>
    </section>
    <section class="panel p-4 mt-3" v-else-if="sub === 'beatgrid'">
      <h2 class="font-semibold mb-2">Beatgrid</h2>
      <div class="text-sm space-y-1">
        <div class="row"><span>Original BPM</span><span class="mono">{{ formatBpm(deck.bpmOriginal) }}</span></div>
        <div class="row"><span>Current BPM (after pitch)</span><span class="mono">{{ formatBpm(deck.bpmCurrent) }}</span></div>
        <div class="row"><span>Pitch</span><span class="mono">{{ deck.pitchPercent.toFixed(1) }}%</span></div>
        <div class="row"><span>Key</span><span class="mono">{{ deck.musicalKey || 'unknown' }}</span></div>
        <div class="row"><span>Key lock (time-stretch)</span><span class="warn">Not available in Web Audio build</span></div>
      </div>
      <p class="text-xs text-muted mt-2">Beatgrid is derived from the BPM analysis at import. Manual anchor editing is planned (DESIGNED) and not yet built.</p>
    </section>
    <section class="panel p-4 mt-3" v-else-if="sub === 'analysis'">
      <h2 class="font-semibold mb-2">Analysis</h2>
      <div v-if="track" class="text-sm space-y-1">
        <div class="row"><span>Loudness</span><span class="mono">{{ track.loudness?.toFixed(1) ?? '—' }} LUFS*</span></div>
        <div class="row"><span>Peak</span><span class="mono">{{ track.peak?.toFixed(3) ?? '—' }}</span></div>
        <div class="row"><span>Energy</span><span class="mono">{{ track.energy?.toFixed(2) ?? '—' }}</span></div>
        <div class="row"><span>Beats detected</span><span class="mono">{{ track.beatTimes?.length ?? 0 }}</span></div>
        <div class="row"><span>Analysis status</span><span class="mono">{{ track.analysisStatus }}</span></div>
      </div>
      <p v-else class="text-sm text-muted">No track loaded.</p>
      <p class="text-xs text-muted mt-2">*Loudness is a perceptual estimate, not an EBU R128 measurement.</p>
    </section>
    <section class="panel p-4 mt-3" v-else-if="sub === 'history'">
      <h2 class="font-semibold mb-2">Deck history</h2>
      <div v-for="h in lib.history.filter(x => x.deckId === deckId).slice(0, 20)" :key="h.id" class="text-sm py-1 flex justify-between">
        <span>{{ trackName(h.trackId) }}</span><span class="mono text-muted">{{ formatTime(h.durationPlayed) }} · {{ new Date(h.playedAt).toLocaleTimeString() }}</span>
      </div>
      <div v-if="!lib.history.some(x => x.deckId === deckId)" class="text-sm text-muted">Nothing played on this deck yet.</div>
    </section>
    <section class="panel p-4 mt-3" v-else>
      <h2 class="font-semibold mb-2">Track info</h2>
      <div v-if="track" class="text-sm space-y-1">
        <div class="row"><span>Title</span><span>{{ track.title }}</span></div>
        <div class="row"><span>Artist</span><span>{{ track.artist }}</span></div>
        <div class="row"><span>Album</span><span>{{ track.album }}</span></div>
        <div class="row"><span>Genre</span><span>{{ track.genre }}</span></div>
        <div class="row"><span>Duration</span><span class="mono">{{ formatTime(track.duration) }}</span></div>
        <div class="row"><span>Codec</span><span class="mono">{{ track.codec }}</span></div>
        <div class="row"><span>Sample rate</span><span class="mono">{{ track.sampleRate ?? '—' }}</span></div>
      </div>
      <p v-else class="text-sm text-muted">No track loaded. Load one from the library.</p>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DeckPanel from '../components/DeckPanel.vue'
import { useEngineStore } from '../stores/engine'
import { useLibraryStore } from '../stores/library'
import { formatBpm, formatTime } from '../types'
const route = useRoute(); const router = useRouter()
const engine = useEngineStore(); const lib = useLibraryStore()
const deckId = computed(() => (route.params.deckId as string || 'A') as 'A' | 'B' | 'C' | 'D')
const deck = computed(() => engine.decks[deckId.value])
const sub = computed(() => {
  const n = String(route.name)
  if (n.startsWith('deck-cues')) return 'cues'
  if (n.startsWith('deck-loops')) return 'loops'
  if (n === 'deck-beatgrid') return 'beatgrid'
  if (n === 'deck-analysis') return 'analysis'
  if (n === 'deck-history') return 'history'
  return 'info'
})
const tabs = [
  { to: `/deck/${deckId.value}`, label: 'Info' },
  { to: `/deck/${deckId.value}/cues`, label: 'Cues' },
  { to: `/deck/${deckId.value}/loops`, label: 'Loops' },
  { to: `/deck/${deckId.value}/beatgrid`, label: 'Beatgrid' },
  { to: `/deck/${deckId.value}/analysis`, label: 'Analysis' },
  { to: `/deck/${deckId.value}/history`, label: 'History' },
]
const active = (to: string) => route.path === to
const track = computed(() => { const id = deck.value?.loadedTrackId; return lib.tracks.find(t => t.id === id) || null })
function trackName(id: string) { const t = lib.tracks.find(x => x.id === id); return t ? t.title : 'Unknown' }
function setHot(d: 'A' | 'B' | 'C' | 'D', i: number) {
  const cur = engine.decks[d]?.hotCues[i]
  engine.setHotCue(d, i, cur != null ? null : engine.engine!.position(d))
}
function goBack() { router.push('/performance') }
</script>
<style scoped>.row { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--border); padding: 4px 0; } .row > span:first-child { color: var(--text-secondary); }</style>
