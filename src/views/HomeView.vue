<template>
  <div class="p-6 space-y-6 overflow-auto">
    <header>
      <h1 class="text-2xl font-bold">Welcome back to NEXDJ</h1>
      <p class="text-secondary text-sm">The Next Generation of DJ Performance. Your library, decks and session are local-first and work offline.</p>
    </header>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      <router-link to="/performance" class="panel p-4 hover:bg-surface2"><div class="text-lg font-semibold">▶ Performance</div><div class="text-xs text-secondary">Open the decks</div></router-link>
      <router-link to="/library/import" class="panel p-4 hover:bg-surface2"><div class="text-lg font-semibold">＋ Import Music</div><div class="text-xs text-secondary">Add audio files</div></router-link>
      <router-link to="/library/scan" class="panel p-4 hover:bg-surface2"><div class="text-lg font-semibold">◎ Scan Library</div><div class="text-xs text-secondary">Analyze tracks</div></router-link>
      <router-link to="/settings/audio" class="panel p-4 hover:bg-surface2"><div class="text-lg font-semibold">⚙ Audio Setup</div><div class="text-xs text-secondary">Devices and output</div></router-link>
      <router-link to="/performance/practice" class="panel p-4 hover:bg-surface2"><div class="text-lg font-semibold">🎧 Practice Mode</div><div class="text-xs text-secondary">Keyboard practice</div></router-link>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Recently Played</h2>
        <div v-if="!lib.recentlyPlayed.length" class="text-sm text-muted">Nothing played yet. Load a track and press play.</div>
        <div v-for="t in lib.recentlyPlayed.slice(0, 5)" :key="t.id" class="flex justify-between text-sm py-1"><span class="truncate">{{ t.title }}</span><span class="text-muted mono">{{ t.playCount }}×</span></div>
      </section>
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Recently Imported</h2>
        <div v-if="!lib.recentlyAdded.length" class="text-sm text-muted">No tracks imported yet.</div>
        <div v-for="t in lib.recentlyAdded.slice(0, 5)" :key="t.id" class="flex justify-between text-sm py-1"><span class="truncate">{{ t.title }}</span><span class="text-muted mono">{{ formatBpm(t.bpm) }}</span></div>
      </section>
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Status</h2>
        <div class="text-sm space-y-1">
          <div>Library: <strong>{{ lib.tracks.length }}</strong> tracks · <strong>{{ lib.playlists.length }}</strong> playlists</div>
          <div>Audio engine: <strong>{{ engine.ready ? 'Ready' : 'Initializing…' }}</strong></div>
          <div>Master level: <span class="mono">{{ (engine.masterLevel * 100).toFixed(0) }}%</span></div>
          <div>Analysis queue: <strong>{{ lib.tracks.filter(t => t.analysisStatus !== 'done').length }}</strong> pending</div>
        </div>
        <div class="flex gap-2 mt-3">
          <router-link to="/diagnostics" class="btn">Diagnostics</router-link>
          <router-link to="/playlists" class="btn">Playlists</router-link>
        </div>
      </section>
    </div>
    <section class="panel p-4">
      <h2 class="font-semibold mb-2">Quick Start</h2>
      <ol class="list-decimal ml-5 text-sm text-secondary space-y-1">
        <li>Import music from <router-link to="/library/import" class="underline">Library → Import</router-link>.</li>
        <li>Open <router-link to="/performance" class="underline">Performance</router-link> and load tracks into Deck A and Deck B.</li>
        <li>Press play, use SYNC, EQ and the crossfader to mix.</li>
        <li>Record your set from <router-link to="/recording" class="underline">Recording</router-link>.</li>
      </ol>
    </section>
  </div>
</template>
<script setup lang="ts">
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
import { formatBpm } from '../types'
const lib = useLibraryStore()
const engine = useEngineStore()
</script>
