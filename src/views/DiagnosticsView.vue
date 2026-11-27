<template>
  <div class="p-6 space-y-4 overflow-auto">
    <h1 class="text-2xl font-bold">Diagnostics <span class="badge badge-implemented">IMPLEMENTED</span></h1>
    <p class="text-secondary text-sm">Real environment checks. Nothing here is simulated — each row reflects this browser's actual capabilities.</p>
    <div class="flex gap-2">
      <button class="btn btn-primary" @click="runTest" :disabled="testing">{{ testing ? 'Running…' : 'Run self-test' }}</button>
      <button class="btn" @click="copyReport">Copy report</button>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Environment</h2>
        <div class="text-sm space-y-1">
          <div class="row"><span>User agent</span><span class="mono truncate">{{ nav.userAgent }}</span></div>
          <div class="row"><span>Web Audio API</span><span :class="cap.webAudio ? 'ok' : 'bad'">{{ cap.webAudio ? 'Available' : 'Missing' }}</span></div>
          <div class="row"><span>IndexedDB</span><span :class="cap.idb ? 'ok' : 'bad'">{{ cap.idb ? 'Available' : 'Missing' }}</span></div>
          <div class="row"><span>MediaRecorder</span><span :class="cap.recorder ? 'ok' : 'bad'">{{ cap.recorder ? 'Available' : 'Missing' }}</span></div>
          <div class="row"><span>Web MIDI</span><span :class="cap.midi ? 'ok' : 'bad'">{{ cap.midi ? 'Available' : 'Unavailable' }}</span></div>
          <div class="row"><span>Engine ready</span><span :class="engine.ready ? 'ok' : 'warn'">{{ engine.ready ? 'Ready' : 'Not initialized' }}</span></div>
          <div class="row"><span>Output devices</span><span class="mono">{{ devices.length }}</span></div>
          <div class="row"><span>Self-test result</span><span :class="testResult === 'pass' ? 'ok' : testResult === 'fail' ? 'bad' : 'muted'">{{ testResult === 'pass' ? 'PASS' : testResult === 'fail' ? 'FAIL' : 'not run' }}</span></div>
        </div>
      </section>
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Library & Storage</h2>
        <div class="text-sm space-y-1">
          <div class="row"><span>Tracks</span><span class="mono">{{ lib.tracks.length }}</span></div>
          <div class="row"><span>Playlists</span><span class="mono">{{ lib.playlists.length }}</span></div>
          <div class="row"><span>Cues</span><span class="mono">{{ lib.cues.length }}</span></div>
          <div class="row"><span>History</span><span class="mono">{{ lib.history.length }}</span></div>
          <div class="row"><span>Unanalyzed</span><span class="mono">{{ lib.tracks.filter(t => t.analysisStatus !== 'done').length }}</span></div>
          <div class="row"><span>Missing files</span><span class="mono">{{ lib.missing.length }}</span></div>
          <div class="row"><span>Stored audio</span><span class="mono">{{ (lib.tracks.reduce((a, t) => a + t.fileSize, 0) / 1048576).toFixed(1) }} MB</span></div>
        </div>
      </section>
    </div>
    <section class="panel p-4">
      <h2 class="font-semibold mb-2">Audio output devices</h2>
      <div v-if="!devices.length" class="text-sm text-muted">No devices enumerated. Grant permission or the OS may hide them until audio is used.</div>
      <div v-for="d in devices" :key="d.deviceId" class="text-sm py-1 flex justify-between"><span>{{ d.label || 'Output device' }}</span><span class="mono text-muted">{{ d.deviceId.slice(0, 8) }}</span></div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
const lib = useLibraryStore()
const engine = useEngineStore()
const nav = navigator
const cap = reactive({ webAudio: false, idb: false, recorder: false, midi: false })
const devices = ref<MediaDeviceInfo[]>([])
const testing = ref(false)
const testResult = ref('')
async function detect() {
  cap.webAudio = !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext)
  cap.idb = 'indexedDB' in window
  cap.recorder = typeof MediaRecorder !== 'undefined'
  cap.midi = 'requestMIDIAccess' in navigator
  try { const d: MediaDeviceInfo[] | undefined = await navigator.mediaDevices?.enumerateDevices(); devices.value = (d || []).filter((x: MediaDeviceInfo) => x.kind === 'audiooutput') } catch { devices.value = [] }
}
async function runTest() {
  testing.value = true; testResult.value = ''
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC()
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate)
    const data = buf.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.sin(i / 10) * 0.1
    const src = ctx.createBufferSource(); src.buffer = buf
    const analyser = ctx.createAnalyser(); src.connect(analyser).connect(ctx.destination)
    await ctx.resume(); src.start()
    await new Promise(r => setTimeout(r, 200)); src.stop(); await ctx.close()
    testResult.value = 'pass'
  } catch (e) { testResult.value = 'fail'; engine.toast('Self-test failed: ' + (e as Error).message, 'error') }
  testing.value = false
}
function copyReport() {
  const text = `NEXDJ Diagnostics\nWebAudio=${cap.webAudio} IndexedDB=${cap.idb} Recorder=${cap.recorder} MIDI=${cap.midi}\nEngine=${engine.ready} Devices=${devices.value.length}\nTracks=${lib.tracks.length} Playlists=${lib.playlists.length} Selftest=${testResult.value}`
  navigator.clipboard?.writeText(text); engine.toast('Report copied', 'success')
}
onMounted(detect)
</script>
<style scoped>
.row { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--border); padding: 4px 0; }
.row > span:first-child { color: var(--text-secondary); }
.ok { color: var(--success); } .bad { color: var(--danger); } .warn { color: var(--warning); } .muted { color: var(--muted); }
</style>
