<template>
  <div class="p-6 space-y-4 overflow-auto">
    <div class="flex items-center gap-3 flex-wrap">
      <h1 class="text-2xl font-bold">{{ title }}</h1>
      <span class="badge badge-implemented">IMPLEMENTED</span>
      <span class="text-sm text-secondary">{{ lib.tracks.length }} tracks</span>
      <div class="ml-auto flex gap-2">
        <label class="btn">Import files<input type="file" accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.opus" multiple class="hidden" @change="onImport" /></label>
        <button class="btn" @click="lib.backup()">Backup (JSON)</button>
      </div>
    </div>
    <div v-if="lib.scanning" class="panel p-3">Scanning… {{ lib.scanProgress }}%</div>
    <div v-if="route.name === 'lib-duplicates'" class="panel p-4">
      <h2 class="font-semibold mb-2">Possible duplicates (by title + artist — files are never auto-deleted)</h2>
      <div v-if="!lib.duplicates.length" class="text-sm text-muted">No duplicates found.</div>
      <div v-for="(g, i) in lib.duplicates" :key="i" class="py-1 text-sm">{{ g.map(t => t.title).join(' · ') }} ({{ g.length }} copies)</div>
    </div>
    <div v-else-if="route.name === 'lib-missing' || route.name === 'lib-unavailable'" class="panel p-4">
      <h2 class="font-semibold mb-2">Missing / unavailable files</h2>
      <div v-if="!lib.missing.length" class="text-sm text-muted">All track files are available.</div>
      <div v-for="t in lib.missing" :key="t.id" class="py-1 text-sm">{{ t.title }} — {{ t.fileName }}</div>
    </div>
    <div v-else-if="route.name === 'lib-backup'" class="panel p-4">
      <h2 class="font-semibold mb-2">Backup</h2>
      <p class="text-sm text-secondary mb-3">Exports library metadata (tracks, playlists, cues) as JSON. Audio files are not included — keep your music files safe.</p>
      <button class="btn btn-primary" @click="lib.backup()">Download backup</button>
    </div>
    <div v-else-if="route.name === 'lib-restore'" class="panel p-4">
      <h2 class="font-semibold mb-2">Restore</h2>
      <p class="text-sm text-secondary mb-3">Restore merges a previously exported backup. Existing tracks are kept; duplicates by ID are skipped.</p>
      <label class="btn">Choose backup file<input type="file" accept=".json,application/json" class="hidden" @change="onRestore" /></label>
    </div>
    <div v-else-if="route.name === 'lib-storage'" class="panel p-4">
      <h2 class="font-semibold mb-2">Storage</h2>
      <div class="text-sm space-y-1">
        <div>Tracks: {{ lib.tracks.length }}</div>
        <div>Audio data stored: {{ (lib.tracks.reduce((a, t) => a + t.fileSize, 0) / 1048576).toFixed(1) }} MB</div>
        <div>Playlists: {{ lib.playlists.length }} · History entries: {{ lib.history.length }}</div>
      </div>
    </div>
    <TrackTable v-if="!['lib-backup', 'lib-restore', 'lib-storage'].includes(String(route.name))" />
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import TrackTable from '../components/TrackTable.vue'
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
const route = useRoute()
const lib = useLibraryStore()
const engine = useEngineStore()
const title = computed(() => String(route.meta.title || 'Library'))
async function onImport(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) {
    const n = await lib.importFiles(input.files)
    engine.toast(`Imported ${n} track(s)`, 'success')
  }
  input.value = ''
}
async function onRestore(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]; if (!file) return
  try {
    const data = JSON.parse(await file.text())
    let added = 0
    for (const t of (data.tracks || [])) {
      if (!lib.tracks.some(x => x.id === t.id)) { await lib.persistTrack(t); added++ }
    }
    engine.toast(`Restore complete: ${added} track(s) added`, 'success')
  } catch { engine.toast('Invalid backup file', 'error') }
  input.value = ''
}
</script>
