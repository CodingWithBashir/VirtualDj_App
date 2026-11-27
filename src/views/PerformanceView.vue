<template>
  <div class="flex flex-col h-full">
    <div class="flex items-center gap-2 p-2 border-b border-border">
      <h1 class="font-bold">Performance</h1>
      <span class="badge badge-implemented">IMPLEMENTED</span>
      <div class="flex gap-1 ml-4">
        <router-link to="/performance/two-deck" class="btn" :class="{ 'btn-primary': route.path.includes('two-deck') || route.path === '/performance' }">2-Deck</router-link>
        <router-link to="/performance/four-deck" class="btn" :class="{ 'btn-primary': route.path.includes('four-deck') }">4-Deck</router-link>
        <router-link to="/performance/three-deck" class="btn" :class="{ 'btn-primary': route.path.includes('three-deck') }">3-Deck</router-link>
        <router-link to="/performance/practice" class="btn" :class="{ 'btn-primary': route.path.includes('practice') }">Practice</router-link>
        <router-link to="/performance/sandbox" class="btn" :class="{ 'btn-primary': route.path.includes('sandbox') }">Sandbox</router-link>
      </div>
      <span v-if="route.path.includes('sandbox')" class="badge badge-progress ml-2">PREVIEW — not routed to master in this build (single output)</span>
      <span v-if="route.path.includes('practice')" class="badge ml-2">Practice timer: {{ practiceTime }}</span>
      <div class="ml-auto flex items-center gap-2">
        <button class="btn" @click="engine.setMuted(!engine.muted)">{{ engine.muted ? 'UNMUTE' : 'MUTE' }}</button>
        <label class="text-xs">Master <input type="range" min="0" max="1" step="0.01" :value="engine.masterVolume" @input="engine.setMasterVolume(Number(($event.target as HTMLInputElement).value))" aria-label="Master volume" /></label>
        <div class="w-24 h-3 bg-surface2 rounded overflow-hidden" role="meter" aria-label="Master level"><div class="h-full bg-success" :style="{ width: `${Math.min(100, engine.masterLevel * 100)}%` }"></div></div>
      </div>
    </div>
    <div class="flex-1 overflow-auto p-3 space-y-3">
      <div class="grid gap-3" :class="deckCount === 2 ? 'grid-cols-1 lg:grid-cols-2' : deckCount === 3 ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'">
        <DeckPanel v-for="d in decks" :key="d" :deck-id="d" />
      </div>
      <section class="panel p-3">
        <div class="flex items-center gap-4">
          <h2 class="font-semibold">Mixer</h2>
          <label class="text-xs flex items-center gap-2">Crossfader
            <input type="range" min="-1" max="1" step="0.01" :value="engine.crossfader" @input="engine.setCrossfader(Number(($event.target as HTMLInputElement).value))" class="w-48" aria-label="Crossfader" />
          </label>
          <span class="mono text-xs">{{ engine.crossfader < -0.1 ? '◀ A' : engine.crossfader > 0.1 ? 'B ▶' : 'CENTER' }}</span>
          <label class="text-xs flex items-center gap-2"><input type="checkbox" :checked="engine.limiter" @change="engine.setLimiter(($event.target as HTMLInputElement).checked)" /> Limiter</label>
          <span class="mono text-xs">Master peak: {{ (engine.masterPeak * 100).toFixed(0) }}%</span>
          <span v-if="engine.masterPeak > 0.95" class="badge badge-deferred">CLIPPING</span>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
          <label v-for="d in decks" :key="d" class="text-xs">Deck {{ d }} fader
            <input type="range" min="0" max="1" step="0.01" :value="engine.decks[d]?.channelVolume ?? 0.9" @input="engine.setChannelVolume(d, Number(($event.target as HTMLInputElement).value))" class="w-full" :aria-label="`Deck ${d} channel volume`" />
          </label>
        </div>
      </section>
      <section class="panel p-3">
        <h2 class="font-semibold mb-2">Library Browser</h2>
        <TrackTable compact />
      </section>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import DeckPanel from '../components/DeckPanel.vue'
import TrackTable from '../components/TrackTable.vue'
import { useEngineStore } from '../stores/engine'
import type { DeckId } from '../types'
const route = useRoute()
const engine = useEngineStore()
const deckCount = computed(() => route.path.includes('four-deck') ? 4 : route.path.includes('three-deck') ? 3 : 2)
const decks = computed<DeckId[]>(() => (['A', 'B', 'C', 'D'] as DeckId[]).slice(0, deckCount.value))
const practiceTime = ref('00:00')
let timer: number | null = null
let start = Date.now()
onMounted(() => { timer = window.setInterval(() => { const s = Math.floor((Date.now() - start) / 1000); practiceTime.value = `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}` }, 1000) })
onBeforeUnmount(() => { if (timer) clearInterval(timer) })
</script>
