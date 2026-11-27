<template>
  <div>
    <div class="flex gap-2 mb-2 flex-wrap">
      <input class="input flex-1 min-w-40" placeholder="Search title, artist, album…" :value="lib.search" @input="lib.search = ($event.target as HTMLInputElement).value" aria-label="Search tracks" />
      <select class="input w-40" :value="lib.filterGenre" @change="lib.filterGenre = ($event.target as HTMLSelectElement).value" aria-label="Filter by genre">
        <option value="">All genres</option><option v-for="g in lib.genres" :key="g" :value="g">{{ g }}</option>
      </select>
      <select class="input w-32" :value="lib.filterKey" @change="lib.filterKey = ($event.target as HTMLSelectElement).value" aria-label="Filter by key">
        <option value="">All keys</option><option v-for="k in lib.keys" :key="k" :value="k">{{ k }}</option>
      </select>
      <select class="input w-36" :value="lib.sortBy" @change="lib.sortBy = ($event.target as HTMLSelectElement).value" aria-label="Sort by">
        <option value="title">Title</option><option value="artist">Artist</option><option value="bpm">BPM</option><option value="duration">Duration</option><option value="dateAdded">Date added</option>
      </select>
    </div>
    <div class="overflow-auto max-h-96 border border-border rounded">
      <table class="w-full text-sm">
        <thead class="sticky top-0 bg-surface2"><tr>
          <th class="text-left p-2">Title</th><th class="text-left p-2">Artist</th><th class="text-left p-2">Album</th>
          <th class="p-2">BPM</th><th class="p-2">Key</th><th class="p-2">Time</th><th class="p-2">Rating</th><th class="p-2">Actions</th>
        </tr></thead>
        <tbody>
          <tr v-for="t in displayed" :key="t.id" class="border-t border-border hover:bg-surface2">
            <td class="p-2 truncate max-w-48">{{ t.title }}</td>
            <td class="p-2 truncate max-w-40">{{ t.artist }}</td>
            <td class="p-2 truncate max-w-40">{{ t.album }}</td>
            <td class="p-2 mono text-center">{{ formatBpm(t.bpm) }}</td>
            <td class="p-2 mono text-center">{{ t.musicalKey || '—' }}</td>
            <td class="p-2 mono text-center">{{ formatTime(t.duration) }}</td>
            <td class="p-2 text-center">
              <button v-for="r in 5" :key="r" class="btn-ghost" @click="rate(t, r)" :aria-label="`Rate ${r} stars`">{{ t.rating >= r ? '★' : '☆' }}</button>
            </td>
            <td class="p-2 flex gap-1 justify-end">
              <button class="btn" @click="loadTo(t, 'A')">→A</button>
              <button class="btn" @click="loadTo(t, 'B')">→B</button>
              <button class="btn" @click="playNow(t)">▶</button>
              <button class="btn btn-danger" @click="remove(t)">✕</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="!displayed.length" class="p-6 text-center text-muted">No tracks match. Import music from Library → Import.</div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
import { formatBpm, formatTime, type Track, type DeckId } from '../types'
defineProps<{ compact?: boolean }>()
const lib = useLibraryStore()
const engine = useEngineStore()
const displayed = computed(() => lib.filteredTracks.slice(0, 200))
async function loadTo(t: Track, d: DeckId) { await engine.loadTrack(d, t) }
async function playNow(t: Track) { await engine.loadTrack('A', t); engine.play('A') }
async function rate(t: Track, r: number) { await lib.persistTrack({ ...t, rating: r, updatedAt: Date.now() }) }
async function remove(t: Track) {
  if (window.confirm(`Remove "${t.title}" from the library? The source file is NOT deleted.`)) await lib.removeTrack(t.id)
}
</script>
