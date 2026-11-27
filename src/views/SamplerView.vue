<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">Sampler</h1>
      <span class="badge badge-implemented">PARTIAL</span>
    </div>
    <p class="text-secondary text-sm mb-4">Load clips into pads and trigger them. Playback works now via a dedicated Web Audio graph. <strong>Honest limitation:</strong> in this build sampler output is not yet routed through the main mixer/crossfader (single browser output) — that routing is planned. Each pad plays its own buffered clip.</p>
    <div class="flex gap-2 mb-3">
      <label class="btn">Load clip into first empty pad<input type="file" accept="audio/*" class="hidden" @change="onImport" /></label>
      <button class="btn" @click="stopAll">Stop all</button>
      <button class="btn" @click="clearAll">Clear</button>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div v-for="(pad, i) in pads" :key="pad.id" class="panel p-3 flex flex-col gap-2" :style="{ borderTopColor: pad.color, borderTopWidth: '3px' }">
        <div class="flex justify-between items-center">
          <span class="font-mono text-xs">PAD {{ i + 1 }}</span>
          <span class="badge" :class="pad.mode === 'loop' ? 'badge-progress' : ''">{{ pad.mode }}</span>
        </div>
        <div class="text-sm truncate">{{ pad.name }}</div>
        <div class="flex gap-1">
          <button class="btn btn-primary flex-1" :disabled="!pad.buffer" @click="play(i)" :class="{ 'bg-success': playing === i }">▶</button>
          <button class="btn" @click="toggleMode(i)">⇄</button>
          <button class="btn btn-danger" @click="clearPad(i)">✕</button>
        </div>
        <label class="text-xs">Gain <input type="range" min="0" max="1.5" step="0.01" :value="pad.gain" @input="pad.gain = Number(($event.target as HTMLInputElement).value)" class="w-full" /></label>
      </div>
    </div>
    <p class="text-xs text-muted mt-3">Pad assignment persistence (across sessions) and per-pad effects are planned (DESIGNED).</p>
  </div>
</template>
<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { useEngineStore } from '../stores/engine'
const engine = useEngineStore()
interface Pad { id: string; name: string; mode: 'oneshot' | 'loop'; color: string; gain: number; buffer: AudioBuffer | null }
const COLORS = ['#8B5CF6', '#22C7E8', '#F59E0B', '#36B37E', '#E45B65', '#A78BFA', '#2DD4BF', '#FB923C']
const pads = ref<Pad[]>(Array.from({ length: 16 }, (_, i) => ({ id: 'pad-' + i, name: 'Empty', mode: 'oneshot', color: COLORS[i % COLORS.length], gain: 1, buffer: null })))
const playing = ref<number | null>(null)
let ctx: AudioContext | null = null
const live: { src: AudioBufferSourceNode; gain: GainNode }[] = []
function ensureCtx() { if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); return ctx }
async function onImport(e: Event) {
  const input = e.target as HTMLInputElement; const file = input.files?.[0]; if (!file) return
  const buf = await file.arrayBuffer()
  const ac = ensureCtx(); const audioBuffer = await ac.decodeAudioData(buf)
  const idx = pads.value.findIndex(p => !p.buffer); const i = idx >= 0 ? idx : 0
  pads.value[i].buffer = audioBuffer; pads.value[i].name = file.name.slice(0, 24)
  engine.toast(`Loaded "${pads.value[i].name}" to pad ${i + 1}`, 'success'); input.value = ''
}
function play(i: number) {
  const pad = pads.value[i]; if (!pad.buffer) return
  const ac = ensureCtx(); const src = ac.createBufferSource(); src.buffer = pad.buffer
  src.loop = pad.mode === 'loop'
  const g = ac.createGain(); g.gain.value = pad.gain
  src.connect(g).connect(ac.destination); src.start(); playing.value = i
  live.push({ src, gain: g })
  src.onended = () => { if (playing.value === i) playing.value = null }
}
function stopAll() { live.forEach(l => { try { l.src.stop() } catch { /* */ } }); live.length = 0; playing.value = null }
function toggleMode(i: number) { pads.value[i].mode = pads.value[i].mode === 'oneshot' ? 'loop' : 'oneshot' }
function clearPad(i: number) { pads.value[i].buffer = null; pads.value[i].name = 'Empty' }
function clearAll() { stopAll(); pads.value.forEach(p => { p.buffer = null; p.name = 'Empty' }) }
onBeforeUnmount(() => { stopAll(); ctx?.close().catch(() => {}) })
</script>
