import { defineStore } from 'pinia'
import { openDB } from 'idb'
import { DEFAULT_SETTINGS, type AppSettings } from '../types'

export const useSettingsStore = defineStore('settings', {
  state: () => ({ settings: { ...DEFAULT_SETTINGS } as AppSettings, loaded: false, onboarded: false }),
  actions: {
    async load() {
      try {
        const d = await openDB('nexdj-library', 1)
        const row = await d.get('settings', 'app') as { key: string; value: AppSettings } | undefined
        if (row?.value) this.settings = { ...DEFAULT_SETTINGS, ...row.value }
        const ob = await d.get('settings', 'onboarded') as { key: string; value: boolean } | undefined
        this.onboarded = !!ob?.value
      } catch { /* first run */ }
      this.loaded = true; this.apply()
    },
    async save() {
      try {
        const d = await openDB('nexdj-library', 1)
        await d.put('settings', { key: 'app', value: this.settings })
      } catch { /* storage unavailable */ }
    },
    async update(patch: Partial<AppSettings>) { this.settings = { ...this.settings, ...patch }; await this.save(); this.apply() },
    async completeOnboarding() {
      this.onboarded = true
      try { const d = await openDB('nexdj-library', 1); await d.put('settings', { key: 'onboarded', value: true }) } catch { /* ignore */ }
    },
    apply() {
      document.documentElement.style.setProperty('--accent', this.settings.accent)
      document.documentElement.style.fontSize = `${16 * this.settings.fontScale}px`
      document.body.classList.toggle('reduced-motion', this.settings.reducedMotion)
      document.body.classList.toggle('high-contrast', this.settings.highContrast)
    },
    reset() { this.settings = { ...DEFAULT_SETTINGS }; void this.save(); this.apply() },
  },
})
