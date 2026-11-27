<template>
  <div class="p-6 max-w-4xl">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">{{ meta.title }}</h1>
      <span class="badge" :class="badgeClass">{{ meta.status }}</span>
    </div>
    <p class="text-secondary mb-4">{{ meta.description }}</p>
    <div v-if="meta.status === 'DEFERRED' || meta.status === 'BLOCKED'" class="panel p-4 mb-4 border-l-4" style="border-left-color: var(--danger)">
      <strong>Not available in this build.</strong>
      <p class="text-sm text-secondary mt-1">This module is planned but not yet implemented. It is shown here so the full product scope is visible and nothing is silently omitted. See <code>FEATURE_STATUS.md</code> for the roadmap and <code>docs/decisions/</code> for why it is deferred. Core DJ playback is unaffected.</p>
    </div>
    <div v-else-if="meta.status === 'DESIGNED'" class="panel p-4 mb-4 border-l-4" style="border-left-color: var(--warning)">
      <strong>Designed, not yet built.</strong>
      <p class="text-sm text-secondary mt-1">This screen has a specification in the route registry and design system, but the module is not implemented yet. See <code>FEATURE_STATUS.md</code>.</p>
    </div>
    <div v-else-if="meta.status === 'IN DEVELOPMENT'" class="panel p-4 mb-4 border-l-4" style="border-left-color: var(--accent-secondary)">
      <strong>In development.</strong>
      <p class="text-sm text-secondary mt-1">Partial implementation. The parts that work are listed below; the rest is tracked in <code>FEATURE_STATUS.md</code>.</p>
    </div>
    <div v-if="meta.features?.length" class="panel p-4">
      <h2 class="font-semibold mb-2">Planned capabilities</h2>
      <ul class="list-disc ml-5 text-sm text-secondary space-y-1">
        <li v-for="f in meta.features" :key="f">{{ f }}</li>
      </ul>
    </div>
    <p class="text-xs text-muted mt-4 mono">Route: {{ meta.registryPath }} · Group: {{ meta.group }}</p>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
const route = useRoute()
const meta = computed(() => route.meta as { title: string; status: string; description: string; features?: string[]; registryPath: string; group: string })
const badgeClass = computed(() => {
  const s = meta.value.status
  if (s === 'IMPLEMENTED' || s === 'TESTED') return 'badge-implemented'
  if (s === 'DEFERRED' || s === 'BLOCKED') return 'badge-deferred'
  if (s === 'IN DEVELOPMENT') return 'badge-progress'
  return 'badge-planned'
})
</script>
