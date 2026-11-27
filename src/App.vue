<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark">NEXDJ</span>
        <span class="brand-sub">Next-Gen DJ</span>
      </div>
      <nav class="nav" aria-label="Primary">
        <div v-for="g in NAV" :key="g.label" class="nav-group">
          <div class="nav-group-label">{{ g.label }}</div>
          <router-link v-for="l in g.links" :key="l.to" :to="l.to" class="nav-link" :class="{ active: isActive(l.to) }">
            <span>{{ l.icon }}</span><span class="nav-text">{{ l.label }}</span>
          </router-link>
        </div>
      </nav>
      <div class="sidebar-foot">
        <button class="btn w-full" @click="openPalette" title="Command palette (Ctrl+K)">⌘ Command <kbd>Ctrl K</kbd></button>
        <div class="text-xs text-muted mt-2">Ver 0.1 · Web Audio build</div>
      </div>
    </aside>
    <main class="content">
      <router-view v-slot="{ Component }">
        <component :is="Component" />
      </router-view>
    </main>
    <div class="toast-stack" role="status" aria-live="polite">
      <div v-for="t in engine.toasts" :key="t.id" class="toast" :class="`toast-${t.kind}`" @click="engine.dismissToast(t.id)">
        {{ t.message }}
      </div>
    </div>
    <CommandPaletteView :overlay="true" v-if="paletteOpen" @close="paletteOpen = false" />
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CommandPaletteView from './views/CommandPaletteView.vue'
import { useEngineStore } from './stores/engine'
const engine = useEngineStore()
const route = useRoute()
const router = useRouter()
const paletteOpen = ref(false)
const NAV = [
  { label: 'Main', links: [
    { to: '/home', label: 'Home', icon: '⌂' },
    { to: '/performance', label: 'Performance', icon: '▶' },
    { to: '/library', label: 'Library', icon: '♫' },
    { to: '/playlists', label: 'Playlists', icon: '≡' },
    { to: '/ai-dj', label: 'AI DJ', icon: '✦' },
  ]},
  { label: 'Mix', links: [
    { to: '/effects', label: 'Effects', icon: '◈' },
    { to: '/sampler', label: 'Sampler', icon: '⧉' },
    { to: '/recording', label: 'Recording', icon: '●' },
    { to: '/visuals', label: 'Visuals', icon: '◐' },
  ]},
  { label: 'Stems & Output', links: [
    { to: '/studio', label: 'Studio', icon: '♪' },
    { to: '/video', label: 'Video', icon: '▦' },
    { to: '/hardware', label: 'Hardware', icon: '⚙' },
  ]},
  { label: 'System', links: [
    { to: '/settings', label: 'Settings', icon: '⚒' },
    { to: '/diagnostics', label: 'Diagnostics', icon: '✚' },
    { to: '/help', label: 'Help', icon: '?' },
  ]},
]
function isActive(to: string) { return route.path === to || route.path.startsWith(to + '/') }
function openPalette() { paletteOpen.value = true }
function isTyping(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}
function onKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return }
  if (e.key === 'Escape') paletteOpen.value = false
  if (isTyping(e)) return
  if (e.code === 'Space') { e.preventDefault(); engine.toggle('A') }
  const deckMap: Record<string, 'A' | 'B' | 'C' | 'D'> = { a: 'A', b: 'B', c: 'C', d: 'D' }
  const deck = deckMap[e.key.toLowerCase()]
  if (deck && engine.decks[deck]) { if (e.shiftKey) engine.cue(deck); else engine.toggle(deck) }
  if (e.key === 'm') engine.setMuted(!engine.muted)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
const _r = computed(() => route.path)
void _r
void router
</script>
<style scoped>
.app-shell { display: grid; grid-template-columns: 220px 1fr; height: 100vh; overflow: hidden; }
.sidebar { background: var(--surface-1); border-right: 1px solid var(--border); display: flex; flex-direction: column; }
.brand { padding: 14px 14px 10px; border-bottom: 1px solid var(--border); }
.brand-mark { font-weight: 800; letter-spacing: 2px; color: var(--accent); font-size: 20px; display: block; }
.brand-sub { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 2px; }
.nav { flex: 1; overflow-y: auto; padding: 8px; }
.nav-group { margin-bottom: 10px; }
.nav-group-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: var(--muted); padding: 6px 8px 2px; }
.nav-link { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 8px; color: var(--text-secondary); text-decoration: none; font-size: 13px; }
.nav-link:hover { background: var(--surface-2); color: var(--text); }
.nav-link.active { background: color-mix(in srgb, var(--accent) 22%, transparent); color: var(--text); }
.nav-link.active span:first-child { color: var(--accent); }
.sidebar-foot { padding: 10px; border-top: 1px solid var(--border); }
.sidebar-foot kbd { font-size: 9px; background: var(--surface-3); padding: 1px 4px; border-radius: 4px; }
.content { overflow: hidden; display: flex; flex-direction: column; }
.content > * { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
.content > .p-6, .content > .p-6.overflow-auto { overflow: auto; }
.toast-stack { position: fixed; right: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 8px; z-index: 50; }
.toast { padding: 10px 14px; border-radius: 8px; font-size: 13px; cursor: pointer; box-shadow: 0 6px 20px rgba(0,0,0,.4); max-width: 320px; }
.toast-info { background: var(--surface-3); color: var(--text); }
.toast-success { background: color-mix(in srgb, var(--success) 30%, var(--surface-3)); color: var(--text); }
.toast-error { background: color-mix(in srgb, var(--danger) 35%, var(--surface-3)); color: var(--text); }
</style>
