<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">Effects</h1>
      <span class="badge badge-implemented">PARTIAL</span>
    </div>
    <p class="text-secondary text-sm mb-4">Real per-deck EQ and filter run in the Web Audio engine. Multi-effect racks (reverb, delay, flanger, beat-slicer) are <strong>designed but not yet implemented</strong> — they are shown here so the scope is visible, and nothing is faked.</p>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="panel p-4" v-for="d in DECK_IDS" :key="d">
        <h2 class="font-semibold mb-2">Deck {{ d }} — EQ / Filter (live)</h2>
        <div class="space-y-2">
          <label class="block text-xs">High <span class="mono float-right">{{ deck(d).eqHigh }} dB</span>
            <input type="range" min="-24" max="24" step="1" :value="deck(d).eqHigh" @input="engine.setEq(d, 'eqHigh', Number(($event.target as HTMLInputElement).value))" class="w-full" :aria-label="`${d} high`" /></label>
          <label class="block text-xs">Mid <span class="mono float-right">{{ deck(d).eqMid }} dB</span>
            <input type="range" min="-24" max="24" step="1" :value="deck(d).eqMid" @input="engine.setEq(d, 'eqMid', Number(($event.target as HTMLInputElement).value))" class="w-full" :aria-label="`${d} mid`" /></label>
          <label class="block text-xs">Low <span class="mono float-right">{{ deck(d).eqLow }} dB</span>
            <input type="range" min="-24" max="24" step="1" :value="deck(d).eqLow" @input="engine.setEq(d, 'eqLow', Number(($event.target as HTMLInputElement).value))" class="w-full" :aria-label="`${d} low`" /></label>
          <label class="block text-xs">Filter <span class="mono float-right">{{ deck(d).filter.toFixed(2) }}</span>
            <input type="range" min="-1" max="1" step="0.01" :value="deck(d).filter" @input="engine.setFilter(d, Number(($event.target as HTMLInputElement).value))" class="w-full" :aria-label="`${d} filter`" /></label>
        </div>
      </section>
    </div>
    <section class="panel p-4 mt-4">
      <h2 class="font-semibold mb-2">Effect library (planned)</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <div v-for="e in EFFECTS" :key="e.id" class="border border-border rounded p-3">
          <div class="flex items-center gap-2"><span class="font-medium">{{ e.name }}</span><span class="badge" :class="e.status === 'IMPLEMENTED' ? 'badge-implemented' : e.status === 'IN DEVELOPMENT' ? 'badge-progress' : 'badge-planned'">{{ e.status }}</span></div>
          <div class="text-xs text-secondary mt-1">{{ e.category }} · {{ e.description }}</div>
        </div>
      </div>
      <p class="text-xs text-muted mt-2">Routing, chains and presets open to capability pages that explain exactly what is and isn't built.</p>
    </section>
  </div>
</template>
<script setup lang="ts">
import { useEngineStore } from '../stores/engine'
import { DECK_IDS, type DeckId, type FeatureStatus } from '../types'
const engine = useEngineStore()
const deck = (d: DeckId) => engine.decks[d]
const EFFECTS = [
  { id: 'eq', name: '3-Band EQ', category: 'Tone', status: 'IMPLEMENTED' as FeatureStatus, description: 'Per-deck high/mid/low gain (live).' },
  { id: 'filter', name: 'Biquad Filter', category: 'Tone', status: 'IMPLEMENTED' as FeatureStatus, description: 'Low/high-pass sweep (live).' },
  { id: 'reverb', name: 'Convolver Reverb', category: 'Time', status: 'DESIGNED' as FeatureStatus, description: 'Impulse-response reverb.' },
  { id: 'delay', name: 'Ping-Pong Delay', category: 'Time', status: 'DESIGNED' as FeatureStatus, description: 'Tempo-synced echo.' },
  { id: 'flanger', name: 'Flanger', category: 'Modulation', status: 'DESIGNED' as FeatureStatus, description: 'Swept comb filter.' },
  { id: 'phaser', name: 'Phaser', category: 'Modulation', status: 'DESIGNED' as FeatureStatus, description: 'Stage all-pass sweep.' },
  { id: 'beat', name: 'Beat Slicer', category: 'Creative', status: 'IN DEVELOPMENT' as FeatureStatus, description: 'Slice and reorder beats.' },
  { id: 'trans', name: 'Transient Shaper', category: 'Dynamics', status: 'DESIGNED' as FeatureStatus, description: 'Attack/release shaping.' },
  { id: 'gate', name: 'Noise Gate', category: 'Dynamics', status: 'DESIGNED' as FeatureStatus, description: 'Threshold gating.' },
]
</script>
