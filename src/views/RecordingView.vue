<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">Recording</h1>
      <span class="badge badge-implemented">IMPLEMENTED</span>
      <span class="badge" v-if="recording">● REC</span>
    </div>
    <p class="text-secondary text-sm mb-4">Captures the live master output (what you hear) via <code>MediaRecorder</code>. This is a real recording — playback on the decks is captured, then downloadable.</p>
    <div class="panel p-4 mb-4">
      <div class="flex items-center gap-3">
        <button class="btn btn-danger" :disabled="recording" @click="start">● Start Recording</button>
        <button class="btn" :disabled="!recording" @click="stop">■ Stop</button>
        <span class="mono text-lg">{{ elapsed }}</span>
        <label class="text-sm ml-auto">Format
          <select class="input" v-model="format" :disabled="recording" aria-label="Recording format">
            <option value="webm">WebM</option><option value="ogg">Ogg</option>
          </select>
        </label>
      </div>
      <p v-if="err" class="text-danger text-sm mt-2">{{ err }}</p>
      <p class="text-xs text-muted mt-2">Note: capture starts after a user gesture (browser autoplay policy). Output container is WebM/Ogg regardless of the selected label; WAV export is planned.</p>
    </div>
    <section class="panel p-4">
      <h2 class="font-semibold mb-2">Recorded sessions ({{ sessions.length }})</h2>
      <div v-if="!sessions.length" class="text-sm text-muted">No recordings yet.</div>
      <div v-for="s in sessions" :key="s.id" class="flex items-center gap-3 py-2 border-t border-border text-sm">
        <span class="mono">{{ formatTime(s.duration) }}</span>
        <span class="flex-1">{{ new Date(s.startedAt).toLocaleString() }}</span>
        <a v-if="s.blobUrl" :href="s.blobUrl" :download="`nexdj-set-${s.id}.${s.format}`" class="btn btn-primary">Download</a>
        <button class="btn btn-danger" @click="remove(s.id)">Delete</button>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { useEngineStore } from '../stores/engine'
import { formatTime, type RecordingSession } from '../types'
const engine = useEngineStore()
const recording = ref(false)
const elapsed = ref('00:00')
const format = ref('webm')
const err = ref('')
const sessions = ref<RecordingSession[]>([])
let rec: MediaRecorder | null = null
let chunks: Blob[] = []
let timer: number | null = null
let started = 0
function mime() { return format.value === 'ogg' ? 'audio/ogg' : 'audio/webm' }
function start() {
  err.value = ''
  const stream = engine.engine?.getRecordStream() ?? null
  if (!stream) { err.value = 'Audio engine not ready.'; return }
  if (!MediaRecorder.isTypeSupported(mime())) { err.value = `Container ${mime()} not supported by this browser; using default.`; }
  try {
    rec = new MediaRecorder(stream, MediaRecorder.isTypeSupported(mime()) ? { mimeType: mime() } : undefined)
  } catch (e) { err.value = 'MediaRecorder failed: ' + (e as Error).message; return }
  chunks = []
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: rec?.mimeType || mime() })
    const ext = rec?.mimeType.includes('ogg') ? 'ogg' : 'webm'
    sessions.value.unshift({ id: String(Date.now()), startedAt: started, endedAt: Date.now(), duration: (Date.now() - started) / 1000, sizeBytes: blob.size, format: ext, status: 'finalized', blobUrl: URL.createObjectURL(blob) })
  }
  started = Date.now(); rec.start(); recording.value = true
  timer = window.setInterval(() => { const s = Math.floor((Date.now() - started) / 1000); elapsed.value = `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}` }, 500)
}
function stop() { rec?.stop(); recording.value = false; if (timer) { clearInterval(timer); timer = null }; elapsed.value = '00:00' }
function remove(id: string) { const s = sessions.value.find(x => x.id === id); if (s?.blobUrl) URL.revokeObjectURL(s.blobUrl); sessions.value = sessions.value.filter(x => x.id !== id) }
onBeforeUnmount(() => { if (rec && recording.value) rec.stop(); if (timer) clearInterval(timer) })
</script>
