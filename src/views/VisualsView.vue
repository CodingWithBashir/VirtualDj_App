<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">Visuals</h1>
      <span class="badge badge-implemented">IMPLEMENTED</span>
    </div>
    <p class="text-secondary text-sm mb-4">A real audio-reactive visualizer driven by the engine's master and per-deck level meters (updated from the Web Audio analyser). It reacts to whatever is playing on the decks.</p>
    <div class="panel p-3">
      <canvas ref="cv" class="w-full rounded" height="320" style="background:#0b0d12"></canvas>
      <div class="flex gap-3 mt-3 items-center flex-wrap">
        <label class="text-sm">Scene
          <select class="input ml-1" v-model="scene" aria-label="Scene"><option value="bars">Bars</option><option value="wave">Wave</option><option value="particles">Particles</option></select>
        </label>
        <label class="text-sm">Color
          <input type="color" v-model="color" class="ml-1" aria-label="Visualizer color" />
        </label>
        <span class="text-sm mono">Master {{ (engine.masterLevel * 100).toFixed(0) }}%</span>
        <span v-for="d in DECK_IDS" :key="d" class="text-sm mono">Deck {{ d }} {{ (engine.decks[d]?.level * 100 || 0).toFixed(0) }}%</span>
      </div>
      <p class="text-xs text-muted mt-2">Advanced scene generation, beat-sync shaders and external video output are planned (DESIGNED) — see FEATURE_STATUS.md. This build uses level metering, not full FFT, for performance honesty.</p>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useEngineStore } from '../stores/engine'
import { DECK_IDS } from '../types'
const engine = useEngineStore()
const cv = ref<HTMLCanvasElement | null>(null)
const scene = ref('bars')
const color = ref('#8B5CF6')
let raf = 0
let phase = 0
function draw() {
  const c = cv.value; if (!c) return
  const ctx = c.getContext('2d'); if (!ctx) return
  const w = c.width = c.clientWidth || 800, h = c.height = 320
  ctx.clearRect(0, 0, w, h)
  const levels = DECK_IDS.map(d => engine.decks[d]?.level ?? 0)
  const master = Math.max(engine.masterLevel, ...levels)
  phase += 0.05
  if (scene.value === 'bars') {
    const n = 48
    for (let i = 0; i < n; i++) {
      const v = master * (0.5 + 0.5 * Math.sin(phase + i * 0.3)) * (0.4 + Math.random() * 0.6 * master)
      const bh = v * h
      ctx.fillStyle = color.value; ctx.globalAlpha = 0.5 + 0.5 * v
      ctx.fillRect(i * (w / n), h - bh, w / n - 2, bh)
    }
  } else if (scene.value === 'wave') {
    ctx.strokeStyle = color.value; ctx.lineWidth = 2; ctx.beginPath()
    for (let x = 0; x < w; x++) {
      const t = x / w
      const y = h / 2 + Math.sin(t * 20 + phase) * (h / 3) * master + Math.sin(t * 7 + phase * 2) * (h / 6) * master
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()
  } else {
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2 + phase
      const r = (40 + (i % 7) * 12) * (1 + master * 1.5)
      const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r
      ctx.fillStyle = color.value; ctx.globalAlpha = 0.3 + master
      ctx.beginPath(); ctx.arc(x, y, 2 + master * 6, 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  raf = requestAnimationFrame(draw)
}
onMounted(() => raf = requestAnimationFrame(draw))
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>
