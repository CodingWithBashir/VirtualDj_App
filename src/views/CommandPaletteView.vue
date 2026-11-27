<template>
  <div class="palette-backdrop" @click.self="$emit('close')">
    <div class="palette panel" role="dialog" aria-label="Command palette">
      <input ref="input" class="input w-full mb-2" placeholder="Search commands, routes, tracks… (Esc to close)" v-model="q" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="run(results[sel])" aria-label="Command palette search" />
      <div class="palette-results overflow-auto max-h-80">
        <div v-for="(r, i) in results" :key="r.key" class="palette-item" :class="{ sel: i === sel }" @mouseenter="sel = i" @click="run(r)">
          <span class="mono text-xs text-muted">{{ r.kind }}</span>
          <span class="flex-1 truncate">{{ r.label }}</span>
          <span class="text-xs text-muted">{{ r.hint }}</span>
        </div>
        <div v-if="!results.length" class="text-sm text-muted p-3">No matches.</div>
      </div>
      <div class="text-xs text-muted mt-2">↑↓ navigate · ↵ run · Esc close</div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ROUTE_REGISTRY } from '../router/registry'
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
const props = defineProps<{ overlay?: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()
const router = useRouter()
const lib = useLibraryStore()
const engine = useEngineStore()
const q = ref('')
const sel = ref(0)
const input = ref<HTMLInputElement | null>(null)
interface Item { key: string; kind: string; label: string; hint: string; run: () => void }
const actions: Item[] = [
  { key: 'a-perf', kind: 'action', label: 'Go to Performance', hint: '/performance', run: () => go('/performance') },
  { key: 'a-lib', kind: 'action', label: 'Import music', hint: '/library/import', run: () => go('/library/import') },
  { key: 'a-rec', kind: 'action', label: 'Open Recording', hint: '/recording', run: () => go('/recording') },
  { key: 'a-mute', kind: 'action', label: 'Toggle Master Mute', hint: 'engine', run: () => engine.setMuted(!engine.muted) },
  { key: 'a-dia', kind: 'action', label: 'Run Diagnostics', hint: '/diagnostics', run: () => go('/diagnostics') },
]
const routes: Item[] = ROUTE_REGISTRY.filter(r => r.status === 'IMPLEMENTED' || r.view === 'specific').map(r => ({
  key: 'r-' + r.name, kind: 'route', label: r.title, hint: r.path, run: () => go(r.path),
}))
const trackItems = (): Item[] => lib.tracks.slice(0, 50).map(t => ({
  key: 't-' + t.id, kind: 'track', label: `${t.title} — ${t.artist}`, hint: formatBpm(t.bpm), run: () => { void engine.loadTrack('A', t); go('/performance') },
})) as unknown as Item[]
function go(p: string) { router.push(p); if (props.overlay) emit('close') }
const results = computed<Item[]>(() => {
  const term = q.value.toLowerCase().trim()
  const base = [...actions, ...routes, ...trackItems()]
  if (!term) return base.slice(0, 20)
  return base.filter(i => (i.label + ' ' + i.hint + ' ' + i.kind).toLowerCase().includes(term)).slice(0, 30)
})
function move(d: number) { sel.value = (sel.value + d + results.value.length) % results.value.length }
function run(r?: Item) { if (!r) return; r.run() }
function formatBpm(bpm: number | null) { return bpm ? bpm.toFixed(1) : '—' }
onMounted(() => input.value?.focus())
</script>
<style scoped>
.palette-backdrop { position: fixed; inset: 0; background: rgba(8,10,14,.6); display: flex; align-items: flex-start; justify-content: center; padding-top: 12vh; z-index: 100; }
.palette { width: min(620px, 92vw); }
.palette-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 6px; cursor: pointer; font-size: 13px; }
.palette-item.sel { background: color-mix(in srgb, var(--accent) 25%, transparent); }
</style>
