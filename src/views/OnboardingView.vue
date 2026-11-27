<template>
  <div class="onboarding">
    <div class="panel onboard-card">
      <div class="brand-mark mb-2">NEXDJ</div>
      <div class="steps flex gap-2 mb-4">
        <span v-for="(s, i) in STEPS" :key="s.key" class="step-dot" :class="{ active: i === step, done: i < step }"></span>
      </div>
      <h1 class="text-xl font-bold mb-2">{{ current.title }}</h1>
      <p class="text-secondary text-sm mb-4">{{ current.body }}</p>
      <div v-if="current.key === 'audio'">
        <button class="btn btn-primary mb-2" @click="testTone">Play test tone</button>
        <p class="text-xs text-muted">If you hear the tone, audio output works. Real device selection arrives with the native build.</p>
      </div>
      <div v-if="current.key === 'library'">
        <label class="btn mb-2">Import a few tracks<input type="file" accept="audio/*" multiple class="hidden" @change="onImport" /></label>
        <p class="text-xs text-muted">Imported tracks are stored locally in your browser (IndexedDB). Nothing leaves your machine.</p>
      </div>
      <div class="flex gap-2 mt-4">
        <button class="btn" v-if="step > 0" @click="step--">Back</button>
        <button class="btn btn-primary ml-auto" @click="next">{{ step === STEPS.length - 1 ? 'Finish & Enter' : 'Next' }}</button>
      </div>
      <button class="btn-ghost text-xs mt-3" @click="skip">Skip setup</button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSettingsStore } from '../stores/settings'
import { useLibraryStore } from '../stores/library'
import { useEngineStore } from '../stores/engine'
const route = useRoute(); const router = useRouter()
const settings = useSettingsStore(); const lib = useLibraryStore(); const engine = useEngineStore()
const STEPS = [
  { key: 'welcome', title: 'Welcome to NEXDJ', body: 'A next-generation DJ application. This quick tour sets up audio and your library. Everything stays local-first.' },
  { key: 'audio', title: 'Audio setup', body: 'NEXDJ plays real audio through your system output. Confirm you can hear a test tone.' },
  { key: 'library', title: 'Import music', body: 'Bring in the tracks you want to mix. You can always add more later from Library → Import.' },
  { key: 'finish', title: 'You’re ready', body: 'Head to Performance to load decks and start mixing. Use Ctrl/Cmd+K for the command palette.' },
]
const step = ref(0)
const STEP_KEYS = ['welcome', 'audio', 'library', 'finish']
const name = String(route.name)
const initIdx = STEP_KEYS.findIndex(k => name.includes(k))
if (initIdx >= 0) step.value = initIdx
const current = computed(() => STEPS[step.value])
function testTone() {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new AC(); const o = ctx.createOscillator(); const g = ctx.createGain()
  o.frequency.value = 440; g.gain.value = 0.05; o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4)
}
async function onImport(e: Event) {
  const input = e.target as HTMLInputElement; if (input.files) { const n = await lib.importFiles(input.files); engine.toast(`Imported ${n} track(s)`, 'success') }; input.value = ''
}
async function finish() { await settings.completeOnboarding(); router.push('/home') }
function next() { if (step.value < STEPS.length - 1) step.value++; else finish() }
function skip() { finish() }
</script>
<style scoped>
.onboarding { height: 100vh; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--accent) 18%, var(--bg)), var(--bg)); }
.onboard-card { width: min(460px, 92vw); padding: 28px; }
.step-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--surface-3); }
.step-dot.active { background: var(--accent); }
.step-dot.done { background: var(--success); }
</style>
