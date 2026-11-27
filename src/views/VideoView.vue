<template>
  <div class="p-6 overflow-auto h-full">
    <div class="flex items-center gap-3 mb-2">
      <h1 class="text-2xl font-bold">Video</h1>
      <span class="badge badge-deferred">DEFERRED</span>
      <span class="badge badge-deferred">No ffmpeg in this build</span>
    </div>
    <div class="panel p-4 mb-4 border-l-4" style="border-left-color: var(--danger)">
      <strong>Not available in this build.</strong>
      <p class="text-sm text-secondary mt-1">Video DJ (mixing/scratching video files, overlays, output to a projector) requires real video decoding and encoding (ffmpeg) and GPU-accelerated rendering — none of which exist in this sandboxed Web Audio build. This screen exists so the full product scope is visible; it is intentionally non-functional.</p>
    </div>
    <div class="panel p-4">
      <h2 class="font-semibold mb-2">What Video DJ needs (native build)</h2>
      <ul class="list-disc ml-5 text-sm text-secondary space-y-1">
        <li>ffmpeg / hardware decode for common containers (MP4, MOV, MKV).</li>
        <li>Per-deck video texture synced to audio playhead and pitch.</li>
        <li>Transition effects, text/logo overlays, and beat-synced generators.</li>
        <li>Independent program/preview outputs for a live visual setup.</li>
      </ul>
      <p class="text-xs text-muted mt-3">Stems-based video (separating audio from video for karaoke-style playback) is also planned and shares the same deferred status. See FEATURE_STATUS.md and docs/decisions/.</p>
    </div>
  </div>
</template>
<script setup lang="ts"></script>
