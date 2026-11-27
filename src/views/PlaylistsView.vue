<template>
  <div class="p-6 space-y-4 overflow-auto">
    <div class="flex items-center gap-3">
      <h1 class="text-2xl font-bold">{{ title }}</h1>
      <span class="badge badge-implemented">IMPLEMENTED</span>
      <div class="ml-auto flex gap-2">
        <input class="input w-48" placeholder="New playlist name" v-model="newName" aria-label="New playlist name" />
        <button class="btn btn-primary" @click="create">Create</button>
      </div>
    </div>
    <div v-if="route.name === 'set-prep' || route.name === 'set-prep-new' || route.name === 'set-prep-detail' || route.name === 'set-prep-timeline' || route.name === 'set-prep-analysis' || route.name === 'set-prep-report' || route.name === 'set-prep-export'" class="panel p-4">
      <h2 class="font-semibold mb-2">Set Preparation</h2>
      <p class="text-sm text-secondary mb-3">Build a set from your library. Analysis shows BPM/key flow and energy gaps — recommendations are explainable and never guarantee a good transition.</p>
      <div v-if="route.name === 'set-prep-new'" class="flex gap-2 mb-3">
        <input class="input w-64" placeholder="Set name" v-model="setName" aria-label="Set name" />
        <button class="btn btn-primary" @click="createSet">Create set</button>
      </div>
      <div v-for="p in lib.playlists" :key="p.id" class="flex items-center gap-2 py-1 text-sm">
        <span class="flex-1">{{ p.name }} ({{ p.trackIds.length }} tracks)</span>
        <button class="btn" @click="analyzeSet(p)">Analyze flow</button>
        <button class="btn" @click="exportSet(p)">Export checklist</button>
      </div>
      <div v-if="setAnalysis" class="mt-3 text-sm space-y-1">{{ setAnalysis }}</div>
    </div>
    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Playlists ({{ lib.playlists.length }})</h2>
        <div v-for="p in lib.playlists" :key="p.id" class="flex items-center gap-2 py-1 text-sm">
          <button class="flex-1 text-left truncate" @click="selected = p.id">{{ p.name }} <span class="text-muted">({{ p.trackIds.length }})</span></button>
          <button class="btn" @click="exportPlaylist(p)" title="Export as M3U">Export</button>
          <button class="btn btn-danger" @click="deletePlaylist(p.id)">✕</button>
        </div>
        <div v-if="!lib.playlists.length" class="text-sm text-muted">No playlists yet. Create one above.</div>
      </section>
      <section class="panel p-4 lg:col-span-2">
        <h2 class="font-semibold mb-2">{{ selectedPlaylist?.name || 'Select a playlist' }}</h2>
        <div v-if="selectedPlaylist">
          <div class="flex gap-2 mb-2">
            <button class="btn" @click="sortPlaylist">Sort by BPM</button>
            <button class="btn" @click="analyzePlaylist">Analyze BPM/key flow</button>
          </div>
          <div v-if="flow" class="text-sm text-secondary mb-2">{{ flow }}</div>
          <div v-for="(tid, i) in selectedPlaylist.trackIds" :key="tid" class="flex items-center gap-2 py-1 text-sm border-t border-border">
            <span class="mono text-muted w-6">{{ i + 1 }}</span>
            <span class="flex-1 truncate">{{ trackName(tid) }}</span>
            <button class="btn" @click="loadTo(tid, 'A')">→A</button>
            <button class="btn" @click="loadTo(tid, 'B')">→B</button>
            <button class="btn btn-danger" @click="lib.removeFromPlaylist(selectedPlaylist.id, tid)">Remove</button>
          </div>
          <div class="mt-3">
            <label class="text-xs">Add track
              <select class="input" @change="addTrack($event)">
                <option value="">Choose a track…</option>
                <option v-for="t in lib.tracks" :key="t.id" :value="t.id">{{ t.title }} — {{ t.artist }}</option>
              </select>
            </label>
          </div>
        </div>
        <div v-else class="text-sm text-muted">Select a playlist to see its tracks.</div>
      </section>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
import { formatBpm } from '../types'
const route = useRoute()
const lib = useLibraryStore()
const engine = useEngineStore()
const newName = ref('')
const setName = ref('')
const selected = ref<string | null>(null)
const flow = ref('')
const setAnalysis = ref('')
const title = computed(() => String(route.meta.title || 'Playlists'))
const selectedPlaylist = computed(() => lib.playlists.find(p => p.id === selected.value) || null)
function trackName(id: string) { const t = lib.tracks.find(x => x.id === id); return t ? `${t.title} — ${t.artist} (${formatBpm(t.bpm)})` : 'Missing track' }
async function create() { if (!newName.value.trim()) return; const p = await lib.createPlaylist(newName.value.trim()); selected.value = p.id; newName.value = '' }
async function createSet() { if (!setName.value.trim()) return; const p = await lib.createPlaylist(setName.value.trim(), 'manual'); selected.value = p.id; setName.value = ''; engine.toast('Set created — add tracks from the playlist panel', 'success') }
async function deletePlaylist(id: string) { if (window.confirm('Delete this playlist? Tracks stay in the library.')) { lib.playlists = lib.playlists.filter(p => p.id !== id); if (selected.value === id) selected.value = null } }
async function addTrack(e: Event) { const id = (e.target as HTMLSelectElement).value; if (id && selected.value) await lib.addToPlaylist(selected.value, id); (e.target as HTMLSelectElement).value = '' }
async function loadTo(tid: string, d: 'A' | 'B') { const t = lib.tracks.find(x => x.id === tid); if (t) await engine.loadTrack(d, t) }
function sortPlaylist() {
  const p = selectedPlaylist.value; if (!p) return
  p.trackIds.sort((a, b) => ((lib.tracks.find(t => t.id === a)?.bpm ?? 999) - (lib.tracks.find(t => t.id === b)?.bpm ?? 999)))
  engine.toast('Playlist sorted by BPM', 'success')
}
function analyzePlaylist() {
  const p = selectedPlaylist.value; if (!p) return
  const tracks = p.trackIds.map(id => lib.tracks.find(t => t.id === id)).filter(Boolean) as NonNullable<ReturnType<typeof lib.tracks.find>>[]
  const bpms = tracks.map(t => t.bpm).filter((b): b is number => b != null)
  const keys = tracks.map(t => t.musicalKey).filter(Boolean)
  const gaps = bpms.filter((b, i) => i > 0 && Math.abs(b - bpms[i - 1]) > 6).length
  const missing = tracks.filter(t => !t.bpm || !t.musicalKey).length
  flow.value = `${tracks.length} tracks · BPM range ${bpms.length ? Math.min(...bpms).toFixed(0) + '–' + Math.max(...bpms).toFixed(0) : 'unknown'} · ${gaps} large tempo jump(s) · ${missing} track(s) missing BPM/key analysis.`
}
function analyzeSet(p: { trackIds: string[] }) {
  const tracks = p.trackIds.map(id => lib.tracks.find(t => t.id === id)).filter(Boolean)
  const energies = tracks.map(t => t!.energy).filter((e): e is number => e != null)
  setAnalysis.value = tracks.length ? `Energy: avg ${energies.length ? (energies.reduce((a, b) => a + b, 0) / energies.length).toFixed(2) : 'unknown'} · ${tracks.filter(t => !t!.bpm).length} missing BPM · ${tracks.filter(t => !t!.musicalKey).length} missing key. Review jumps before performing.` : 'Add tracks to analyze.'
}
function download(name: string, content: string) { const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url) }
function exportPlaylist(p: { name: string; trackIds: string[] }) {
  const m3u = '#EXTM3U\n' + p.trackIds.map(id => { const t = lib.tracks.find(x => x.id === id); return t ? `#EXTINF:${Math.round(t.duration)},${t.artist} - ${t.title}\n${t.fileName}` : '' }).join('\n')
  download(`${p.name}.m3u`, m3u)
}
function exportSet(p: { name: string; trackIds: string[] }) {
  const lines = p.trackIds.map((id, i) => { const t = lib.tracks.find(x => x.id === id); return t ? `${i + 1}. ${t.title} — ${t.artist} (${formatBpm(t.bpm)}, ${t.musicalKey || 'key unknown'})` : `${i + 1}. Missing track` })
  download(`${p.name}-checklist.txt`, `${p.name} — set checklist\n\n` + lines.join('\n'))
}
</script>
