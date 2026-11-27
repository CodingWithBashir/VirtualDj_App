<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">Hardware</h1>
      <span class="badge badge-implemented">PARTIAL</span>
    </div>
    <p class="text-secondary text-sm mb-4">Detects real audio output devices and, where the browser exposes Web MIDI, connected controllers. Mapping assignment is <strong>designed but not yet active</strong> — detection is real; live control binding is planned.</p>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Audio output devices</h2>
        <div v-if="!audioDevs.length" class="text-sm text-muted">No devices enumerated yet.</div>
        <div v-for="d in audioDevs" :key="d.deviceId" class="text-sm py-1 flex justify-between border-b border-border"><span>{{ d.label || 'Output' }}</span><span class="mono text-muted">{{ d.deviceId.slice(0, 6) }}</span></div>
        <button class="btn mt-3" @click="refreshAudio">Refresh</button>
      </section>
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">MIDI controllers</h2>
        <div v-if="midiStatus === 'unsupported'" class="text-sm text-warn">Web MIDI not available in this browser. Detection is real where supported (Chrome/Edge).</div>
        <div v-else-if="midiStatus === 'denied'" class="text-sm text-danger">MIDI permission denied.</div>
        <div v-else-if="!midiDevices.length" class="text-sm text-muted">No MIDI devices detected. Connect a controller and refresh.</div>
        <div v-for="d in midiDevices" :key="d.id" class="text-sm py-1 border-b border-border">{{ d.name }} <span class="text-muted">({{ d.type }})</span></div>
        <button class="btn mt-3" @click="refreshMidi" :disabled="midiStatus === 'unsupported'">Refresh MIDI</button>
      </section>
    </div>
    <section class="panel p-4 mt-4">
      <h2 class="font-semibold mb-2">Mappings (planned)</h2>
      <p class="text-sm text-secondary mb-2">The table below shows the intended control surface. Live binding is not active in this build.</p>
      <table class="w-full text-sm">
        <thead class="text-left text-muted"><tr><th class="p-1">Control</th><th class="p-1">Action</th><th class="p-1">Status</th></tr></thead>
        <tbody>
          <tr v-for="m in DEFAULT_MAP" :key="m.control" class="border-t border-border"><td class="p-1">{{ m.control }}</td><td class="p-1">{{ m.action }}</td><td class="p-1"><span class="badge badge-planned">{{ m.status }}</span></td></tr>
        </tbody>
      </table>
    </section>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useEngineStore } from '../stores/engine'
const engine = useEngineStore()
const audioDevs = ref<MediaDeviceInfo[]>([])
const midiDevices = ref<{ id: string; name: string; type: string }[]>([])
const midiStatus = ref<'idle' | 'ok' | 'denied' | 'unsupported'>('idle')
const DEFAULT_MAP = [
  { control: 'Jog wheel', action: 'Scratch / nudge', status: 'DESIGNED' as const },
  { control: 'Play/Pause', action: 'Deck play toggle', status: 'DESIGNED' as const },
  { control: 'CUE', action: 'Set/seek cue', status: 'DESIGNED' as const },
  { control: 'Pitch fader', action: 'Tempo', status: 'DESIGNED' as const },
  { control: 'Crossfader', action: 'Mix A/B', status: 'DESIGNED' as const },
  { control: 'EQ knobs', action: 'High/Mid/Low', status: 'DESIGNED' as const },
  { control: 'FX knob', action: 'Filter', status: 'DESIGNED' as const },
]
async function refreshAudio() { try { const d = await navigator.mediaDevices?.enumerateDevices(); audioDevs.value = (d || []).filter(x => x.kind === 'audiooutput') } catch { audioDevs.value = [] } }
async function refreshMidi() {
  if (!('requestMIDIAccess' in navigator)) { midiStatus.value = 'unsupported'; return }
  try {
    const access = await (navigator as unknown as { requestMIDIAccess: () => Promise<{ inputs: Map<string, { name: string }>; onstatechange: null | (() => void) }> }).requestMIDIAccess()
    midiDevices.value = [...access.inputs.values()].map(i => ({ id: i.name, name: i.name, type: 'input' }))
    midiStatus.value = 'ok'
  } catch { midiStatus.value = 'denied' }
}
onMounted(() => { refreshAudio(); refreshMidi() })
</script>
<style scoped>.text-warn { color: var(--warning); } .text-danger { color: var(--danger); }</style>
