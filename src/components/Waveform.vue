<template>
  <div class="relative w-full" :style="{ height: height + 'px' }" @click="onClick" role="slider" :aria-label="`Waveform for deck ${deckId}`" :aria-valuenow="Math.round(progress * 100)" tabindex="0" @keydown="onKey">
    <canvas ref="canvas" class="w-full h-full block rounded" :width="width" :height="height"></canvas>
    <div v-if="!peaks" class="absolute inset-0 flex items-center justify-center text-muted text-sm">No track loaded — load a track to see its waveform</div>
  </div>
</template>
<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, computed } from 'vue'
import type { DeckId, Track } from '../types'
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
import { useSettingsStore } from '../stores/settings'

const props = defineProps<{ deckId: DeckId; track: Track | null; height?: number }>()
const height = computed(() => props.height ?? 96)
const width = ref(800)
const canvas = ref<HTMLCanvasElement | null>(null)
const lib = useLibraryStore()
const engine = useEngineStore()
const settings = useSettingsStore()
const peaks = ref<Float32Array | null>(null)
const progress = ref(0)
let raf = 0

async function loadPeaks() {
  if (!props.track) { peaks.value = null; return }
  if (props.track.peaks) { peaks.value = props.track.peaks; return }
  const buf = await lib.getBuffer(props.track)
  if (!buf) { peaks.value = null; return }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const tmp = new AC()
  try {
    const ab = await tmp.decodeAudioData(buf.slice(0))
    const { computePeaks } = await import('../engine/analysis')
    peaks.value = computePeaks(ab, 1200)
  } catch { peaks.value = null } finally { await tmp.close() }
}
watch(() => props.track?.id, loadPeaks, { immediate: true })

function draw() {
  const c = canvas.value; if (!c) return
  const ctx = c.getContext('2d'); if (!ctx) return
  const w = c.width, h = c.height
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#171B22'; ctx.fillRect(0, 0, w, h)
  const deckColor = settings.settings.deckColors[props.deckId]
  const palette = settings.settings.waveformPalette
  if (peaks.value) {
    const n = peaks.value.length
    for (let x = 0; x < w; x++) {
      const p = peaks.value[Math.floor((x / w) * n)] || 0
      const bh = Math.max(1, p * (h - 8))
      if (palette === 'mono') ctx.fillStyle = '#A5AFBC'
      else if (palette === 'high-contrast') ctx.fillStyle = p > 0.8 ? '#E45B65' : '#F2F4F7'
      else ctx.fillStyle = x / w < progress.value ? deckColor : '#4A5568'
      ctx.fillRect(x, (h - bh) / 2, 1, bh)
    }
    // cue + hot cues + loop
    const deck = engine.decks[props.deckId]
    if (deck) {
      ctx.fillStyle = '#E5A93D'; ctx.fillRect((deck.cuePosition / Math.max(1, deck.duration)) * w, 0, 2, h)
      deck.hotCues.forEach((hc, i) => { if (hc != null) { ctx.fillStyle = ['#8B5CF6', '#22C7E8', '#F59E0B', '#36B37E'][i]; ctx.fillRect((hc / Math.max(1, deck.duration)) * w, 0, 2, h) } })
      if (deck.loop.active) { ctx.fillStyle = 'rgba(139,92,246,0.25)'; ctx.fillRect((deck.loop.start / Math.max(1, deck.duration)) * w, 0, ((deck.loop.end - deck.loop.start) / Math.max(1, deck.duration)) * w, h) }
    }
  }
  ctx.fillStyle = '#F2F4F7'; ctx.fillRect(progress.value * w, 0, 2, h)
}
function tick() {
  const deck = engine.decks[props.deckId]
  if (deck && deck.duration) progress.value = deck.playhead / deck.duration
  draw(); raf = requestAnimationFrame(tick)
}
function onClick(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const t = ((e.clientX - rect.left) / rect.width) * (engine.decks[props.deckId]?.duration || 0)
  engine.seek(props.deckId, t)
}
function onKey(e: KeyboardEvent) {
  const d = engine.decks[props.deckId]?.duration || 0
  if (e.key === 'ArrowRight') engine.seek(props.deckId, (engine.decks[props.deckId]?.playhead || 0) + 5)
  if (e.key === 'ArrowLeft') engine.seek(props.deckId, (engine.decks[props.deckId]?.playhead || 0) - 5)
  void d
}
onMounted(() => { tick() })
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>
