<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">{{ title }}</h1>
      <span class="badge badge-implemented">IMPLEMENTED</span>
    </div>
    <p class="text-secondary text-sm mb-4">{{ route.meta.description }}</p>
    <div class="grid grid-cols-1 lg:grid-cols-4 gap-4">
      <aside class="panel p-3">
        <div class="text-xs uppercase text-muted mb-2">Sections</div>
        <router-link v-for="s in sections" :key="s.to" :to="s.to" class="block py-1 px-2 rounded hover:bg-surface2" :class="{ 'bg-surface2 text-accent': route.path === s.to }">{{ s.label }}</router-link>
      </aside>
      <section class="panel p-4 lg:col-span-3">
        <!-- Appearance -->
        <template v-if="is('settings-appearance', 'settings-theme', 'settings-general')">
          <h2 class="font-semibold mb-3">Appearance & General</h2>
          <label class="block mb-3"><span class="text-sm">Accent color</span>
            <input type="color" :value="cfg.accent" @input="update({ accent: ($event.target as HTMLInputElement).value })" class="ml-2" aria-label="Accent color" /></label>
          <label class="block mb-3"><span class="text-sm">Font scale ({{ cfg.fontScale.toFixed(2) }}×)</span>
            <input type="range" min="0.8" max="1.4" step="0.05" :value="cfg.fontScale" @input="update({ fontScale: Number(($event.target as HTMLInputElement).value) })" class="w-full" aria-label="Font scale" /></label>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.reducedMotion" @change="update({ reducedMotion: ($event.target as HTMLInputElement).checked })" /> Reduced motion</label>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.highContrast" @change="update({ highContrast: ($event.target as HTMLInputElement).checked })" /> High contrast</label>
          <label class="block mb-2"><span class="text-sm">Density</span>
            <select class="input ml-2" :value="cfg.density" @change="update({ density: ($event.target as HTMLSelectElement).value as 'compact' | 'comfortable' })" aria-label="Density">
              <option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
          <label class="block mb-2"><span class="text-sm">Startup behavior</span>
            <select class="input ml-2" :value="cfg.startupBehavior" @change="update({ startupBehavior: ($event.target as HTMLSelectElement).value as 'home' | 'performance' | 'last' })" aria-label="Startup">
              <option value="home">Home</option><option value="performance">Performance</option><option value="last">Last screen</option></select></label>
        </template>
        <!-- Audio -->
        <template v-else-if="is('settings-audio', 'settings-audio-output', 'settings-audio-input', 'settings-audio-buffer', 'settings-audio-sr', 'settings-audio-latency', 'settings-audio-headphones', 'settings-audio-advanced', 'settings-audio-devices')">
          <h2 class="font-semibold mb-3">Audio</h2>
          <p class="text-sm text-secondary mb-3">In this Web Audio build, the output is the browser's default device. The Tauri/native shell (planned) will expose real device selection and ASIO/CoreAudio low-latency paths.</p>
          <label class="block mb-2"><span class="text-sm">Sample rate</span>
            <select class="input ml-2" :value="cfg.sampleRate" @change="update({ sampleRate: Number(($event.target as HTMLSelectElement).value) })" aria-label="Sample rate">
              <option :value="44100">44100</option><option :value="48000">48000</option><option :value="96000">96000</option></select></label>
          <label class="block mb-2"><span class="text-sm">Buffer size (latency hint): {{ cfg.bufferSize }}</span>
            <select class="input ml-2" :value="cfg.bufferSize" @change="update({ bufferSize: Number(($event.target as HTMLSelectElement).value) })" aria-label="Buffer size">
              <option :value="128">128</option><option :value="256">256</option><option :value="512">512</option><option :value="1024">1024</option></select></label>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.limiter" @change="update({ limiter: ($event.target as HTMLInputElement).checked })" /> Master limiter (enabled in engine)</label>
          <label class="block mb-2"><span class="text-sm">Headphone device</span>
            <input class="input ml-2" :value="cfg.headphoneDevice" @change="update({ headphoneDevice: ($event.target as HTMLInputElement).value })" aria-label="Headphone device" /></label>
        </template>
        <!-- Library -->
        <template v-else-if="is('settings-library', 'settings-lib-scanning', 'settings-lib-metadata', 'settings-lib-storage', 'settings-lib-backup')">
          <h2 class="font-semibold mb-3">Library</h2>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.autoScan" @change="update({ autoScan: ($event.target as HTMLInputElement).checked })" /> Auto-scan folders on launch</label>
          <p class="text-sm text-secondary mb-2">Scan folders (native picker — planned): selecting folders is supported in the Tauri build. In this build you import files directly.</p>
          <button class="btn" @click="go('/library/import')">Open file importer</button>
        </template>
        <!-- AI -->
        <template v-else-if="is('settings-ai', 'settings-ai-privacy')">
          <h2 class="font-semibold mb-3">AI & Privacy</h2>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.aiEnabled" @change="update({ aiEnabled: ($event.target as HTMLInputElement).checked })" /> Enable AI assist</label>
          <label class="block mb-2"><span class="text-sm">AI provider</span>
            <select class="input ml-2" :value="cfg.aiProvider" @change="update({ aiProvider: ($event.target as HTMLSelectElement).value as 'local-rules' | 'none' })" aria-label="AI provider">
              <option value="local-rules">Local rules only (no network)</option><option value="none">Disabled</option></select></label>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.cloudConsent" @change="update({ cloudConsent: ($event.target as HTMLInputElement).checked })" /> Allow cloud features</label>
          <p class="text-xs text-muted mt-2">Default is local-only. Cloud features are not implemented; this toggle documents consent intent and nothing is sent without it.</p>
        </template>
        <!-- Recording -->
        <template v-else-if="is('settings-recording', 'settings-recording-routing')">
          <h2 class="font-semibold mb-3">Recording</h2>
          <label class="block mb-2"><span class="text-sm">Recording format</span>
            <select class="input ml-2" :value="cfg.recordingFormat" @change="update({ recordingFormat: ($event.target as HTMLSelectElement).value })" aria-label="Recording format">
              <option value="webm">WebM (Ogg/Vorbis)</option><option value="ogg">Ogg</option><option value="wav">WAV*</option></select></label>
          <p class="text-xs text-muted mt-2">The live recorder captures the master output via MediaRecorder. WAV export is planned (DESIGNED) — current output is WebM/Ogg.</p>
        </template>
        <!-- Network/Security -->
        <template v-else-if="is('settings-network', 'settings-security')">
          <h2 class="font-semibold mb-3">{{ title }}</h2>
          <p class="text-sm text-secondary mb-2">Network: NEXDJ is local-first. With AI/cloud consent off (default), no outbound network calls are made by the core app.</p>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.notifications" @change="update({ notifications: ($event.target as HTMLInputElement).checked })" /> In-app notifications</label>
          <label class="flex items-center gap-2 mb-2"><input type="checkbox" :checked="cfg.confirmations" @change="update({ confirmations: ($event.target as HTMLInputElement).checked })" /> Confirm destructive actions</label>
        </template>
        <!-- Shortcuts -->
        <template v-else-if="is('settings-shortcuts', 'custom-shortcuts', 'custom-keyboard')">
          <h2 class="font-semibold mb-3">Shortcuts</h2>
          <div class="text-sm space-y-1">
            <div v-for="(k, label) in shortcutList" :key="label" class="row"><span>{{ label }}</span><span class="mono">{{ k }}</span></div>
          </div>
          <p class="text-xs text-muted mt-2">Shortcut editing is planned (DESIGNED). Current bindings are fixed.</p>
        </template>
        <template v-else>
          <h2 class="font-semibold mb-3">{{ title }}</h2>
          <p class="text-sm text-secondary">This settings section is part of the full product scope. The controls shown above cover the implemented subset; the rest are documented in FEATURE_STATUS.md.</p>
          <button class="btn btn-danger mt-3" @click="reset">Reset all settings</button>
        </template>
      </section>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSettingsStore } from '../stores/settings'
import { useEngineStore } from '../stores/engine'
import type { AppSettings } from '../types'
const route = useRoute(); const router = useRouter()
const settings = useSettingsStore()
const cfg = computed(() => settings.settings)
const engine = useEngineStore()
const title = computed(() => String(route.meta.title || 'Settings'))
const sections = [
  { to: '/settings/general', label: 'General' },
  { to: '/settings/appearance', label: 'Appearance' },
  { to: '/settings/audio', label: 'Audio' },
  { to: '/settings/library', label: 'Library' },
  { to: '/settings/ai', label: 'AI & Privacy' },
  { to: '/settings/recording', label: 'Recording' },
  { to: '/settings/shortcuts', label: 'Shortcuts' },
  { to: '/settings/network', label: 'Network & Security' },
]
const shortcutList: Record<string, string> = { 'Play/Pause Deck A': 'Space', 'Toggle Deck (A/B/C/D)': 'A/B/C/D', 'Cue (hold Shift)': 'Shift + letter', 'Mute master': 'M', 'Command palette': 'Ctrl/Cmd + K' }
function is(...names: string[]) { return names.includes(String(route.name)) }
function update(patch: Partial<AppSettings>) { settings.update(patch); engine.toast('Settings saved', 'success') }
function go(p: string) { router.push(p) }
function reset() { settings.reset(); engine.toast('Settings reset', 'success') }
</script>
<style scoped>.row { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--border); padding: 4px 0; }</style>
