<template>
  <section class="panel p-3 flex flex-col gap-2" :aria-label="`Deck ${deckId}`">
    <header class="flex items-center gap-2">
      <span class="badge" :style="{ borderColor: color, color }">DECK {{ deckId }}</span>
      <div class="flex-1 min-w-0">
        <div class="truncate font-semibold">{{ track?.title || 'No track loaded' }}</div>
        <div class="text-xs text-secondary truncate">{{ track?.artist || 'Load a track from the library' }}</div>
      </div>
      <span class="mono text-sm">{{ formatBpm(deck.bpmCurrent) }} BPM</span>
      <span class="mono text-sm">{{ deck.musicalKey || '—' }}</span>
    </header>
    <Waveform :deck-id="deckId" :track="track" :height="88" />
    <div class="flex items-center gap-3 mono text-xs">
      <span>{{ formatTime(deck.playhead) }}</span><span class="text-muted">/</span><span>{{ formatTime(deck.duration) }}</span>
      <span class="ml-auto">{{ deck.pitchPercent >= 0 ? '+' : '' }}{{ deck.pitchPercent.toFixed(2) }}%</span>
      <span v-if="deck.syncEnabled" class="badge badge-progress">SYNC</span>
      <span v-if="deck.quantize" class="badge">QUANTIZE</span>
      <span v-if="deck.keyLock" class="badge">KEY LOCK</span>
      <span v-if="deck.loop.active" class="badge badge-progress">LOOP {{ deck.loop.sizeBeats }}b</span>
    </div>
    <div class="flex items-center gap-2">
      <button class="btn" @click="engine.cue(deckId)" title="Cue (C)">CUE</button>
      <button class="btn btn-primary flex-1" @click="engine.toggle(deckId)" :aria-label="deck.playbackState === 'playing' ? 'Pause' : 'Play'">
        {{ deck.playbackState === 'playing' ? '❚❚ PAUSE' : '▶ PLAY' }}
      </button>
      <button class="btn" @click="engine.sync(deckId, otherDeck)" title="Sync BPM to other deck">SYNC</button>
      <button class="btn" @click="engine.stop(deckId)" title="Stop">■</button>
      <button class="btn" @click="showLoad = !showLoad">LOAD</button>
    </div>
    <div v-if="showLoad" class="panel-2 p-2 max-h-40 overflow-auto">
      <div v-for="t in lib.tracks.slice(0, 30)" :key="t.id" class="flex gap-2 items-center py-1 text-sm">
        <span class="flex-1 truncate">{{ t.title }} — {{ t.artist }}</span>
        <button class="btn" @click="load(t)">Load</button>
      </div>
      <div v-if="!lib.tracks.length" class="text-sm text-muted">Library is empty. Import music first.</div>
    </div>
    <div class="grid grid-cols-2 gap-2 text-xs">
      <label>Pitch <input type="range" min="-50" max="50" step="0.1" :value="deck.pitchPercent" @input="engine.setPitch(deckId, Number(($event.target as HTMLInputElement).value))" class="w-full" aria-label="Pitch percent" /></label>
      <label>Gain <input type="range" min="0" max="1.5" step="0.01" :value="deck.gain" @input="engine.setGain(deckId, Number(($event.target as HTMLInputElement).value))" class="w-full" aria-label="Deck gain" /></label>
      <label>EQ Low <input type="range" min="-24" max="24" step="1" :value="deck.eqLow" @input="engine.setEq(deckId, 'eqLow', Number(($event.target as HTMLInputElement).value))" class="w-full" aria-label="EQ low" /></label>
      <label>EQ Mid <input type="range" min="-24" max="24" step="1" :value="deck.eqMid" @input="engine.setEq(deckId, 'eqMid', Number(($event.target as HTMLInputElement).value))" class="w-full" aria-label="EQ mid" /></label>
      <label>EQ High <input type="range" min="-24" max="24" step="1" :value="deck.eqHigh" @input="engine.setEq(deckId, 'eqHigh', Number(($event.target as HTMLInputElement).value))" class="w-full" aria-label="EQ high" /></label>
      <label>Filter <input type="range" min="-1" max="1" step="0.01" :value="deck.filter" @input="engine.setFilter(deckId, Number(($event.target as HTMLInputElement).value))" class="w-full" aria-label="Filter" /></label>
    </div>
    <div class="flex gap-1 flex-wrap">
      <button class="btn" @click="engine.pitchBend(deckId, -1)" title="Pitch bend down">◀◀</button>
      <button class="btn" @click="engine.pitchBend(deckId, 1)" title="Pitch bend up">▶▶</button>
      <button class="btn" @click="engine.setLoop(deckId, 4)">LOOP 4</button>
      <button class="btn" @click="engine.setLoop(deckId, 8)">LOOP 8</button>
      <button class="btn" @click="engine.clearLoop(deckId)">LOOP OFF</button>
      <button v-for="i in 4" :key="i" class="btn" @click="setHot(i - 1)" :title="`Hot cue ${i}`">{{ i }}</button>
      <button class="btn" @click="jump(-10)">-10s</button>
      <button class="btn" @click="jump(10)">+10s</button>
    </div>
    <div class="h-2 bg-surface2 rounded overflow-hidden" role="meter" :aria-label="`Deck ${deckId} level`">
      <div class="h-full" :style="{ width: `${Math.min(100, deck.level * 100)}%`, background: deck.level > 0.9 ? '#E45B65' : color }"></div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { DeckId, Track } from '../types'
import { formatTime, formatBpm } from '../types'
import { useEngineStore } from '../stores/engine'
import { useLibraryStore } from '../stores/library'
import { useSettingsStore } from '../stores/settings'
import Waveform from './Waveform.vue'

const props = defineProps<{ deckId: DeckId }>()
const engine = useEngineStore()
const lib = useLibraryStore()
const settings = useSettingsStore()
const showLoad = ref(false)
const deck = computed(() => engine.decks[props.deckId])
const color = computed(() => settings.settings.deckColors[props.deckId])
const otherDeck = computed<DeckId>(() => (props.deckId === 'A' ? 'B' : 'A'))
const track = computed<Track | null>(() => lib.tracks.find(t => t.id === deck.value?.loadedTrackId) || null)
async function load(t: Track) { await engine.loadTrack(props.deckId, t); showLoad.value = false }
function setHot(i: number) {
  const d = deck.value
  if (d.hotCues[i] == null) engine.setHotCue(props.deckId, i, d.playhead)
  else engine.seek(props.deckId, d.hotCues[i]!)
}
function jump(s: number) { engine.seek(props.deckId, (deck.value.playhead || 0) + s) }
</script>
