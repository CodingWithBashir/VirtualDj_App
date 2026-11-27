<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">Studio</h1>
      <span class="badge badge-planned">DESIGNED</span>
    </div>
    <div class="panel p-4 mb-4 border-l-4" style="border-left-color: var(--warning)">
      <strong>Designed, not implemented in this build.</strong>
      <p class="text-sm text-secondary mt-1">Studio is a planned multi-track arrangement/transition editor. None of its editing controls are functional yet. The blocks below describe the intended design so the scope is visible; they are not wired to a real engine.</p>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">Intended capabilities</h2>
        <ul class="list-disc ml-5 text-sm text-secondary space-y-1">
          <li>Multi-track timeline with beat-aligned arrangement of your library tracks.</li>
          <li>Transition builder: place, trim and crossfade segments with editable curves.</li>
          <li>Per-clip gain/normalize and fades (reusing the analysis already computed).</li>
          <li>Export to a single mixed file (planned WAV/FLAC in the native build).</li>
        </ul>
      </section>
      <section class="panel p-4">
        <h2 class="font-semibold mb-2">What is real today</h2>
        <ul class="list-disc ml-5 text-sm text-secondary space-y-1">
          <li>Track analysis (BPM, key, loudness, peaks) — already computed on import.</li>
          <li>Live two-deck mixing in <router-link to="/performance" class="underline">Performance</router-link> with real audio.</li>
          <li>Set preparation BPM/key flow analysis in <router-link to="/playlists" class="underline">Playlists</router-link>.</li>
        </ul>
        <p class="text-xs text-muted mt-2">Why deferred: Studio needs offline render + file export. The Tauri/native build (where ffmpeg/libsndfile are available) is the right place; the Web Audio build here focuses on live performance.</p>
      </section>
    </div>
  </div>
</template>
<script setup lang="ts"></script>
