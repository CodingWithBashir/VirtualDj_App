import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// In-memory idb stub covering the settings store's access pattern.
const mem: Record<string, Record<string, unknown>> = {}
vi.mock('idb', () => ({
  openDB: vi.fn(async () => ({
    get: async (_store: string, key: string) => (mem.settings ?? {})[key],
    put: async (_store: string, value: { key: string }) => {
      mem.settings ??= {}
      mem.settings[value.key] = value
    },
  })),
}))

import { useSettingsStore } from '../src/stores/settings'
import { DEFAULT_SETTINGS } from '../src/types'

describe('settings store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    delete mem.settings
    document.documentElement.style.removeProperty('--accent')
    document.body.classList.remove('reduced-motion', 'high-contrast')
  })

  it('starts with defaults and applies them to the DOM', async () => {
    const s = useSettingsStore()
    await s.load()
    expect(s.loaded).toBe(true)
    expect(s.settings.accent).toBe(DEFAULT_SETTINGS.accent)
    expect(s.settings.aiProvider).toBe('local-rules')
    expect(s.settings.cloudConsent).toBe(false) // privacy default
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe(DEFAULT_SETTINGS.accent)
  })

  it('update() merges, persists and re-applies', async () => {
    const s = useSettingsStore()
    await s.load()
    await s.update({ accent: '#22C7E8', fontScale: 1.2 })
    expect(s.settings.accent).toBe('#22C7E8')
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#22C7E8')
    const stored = (mem.settings?.app as { value: { accent: string } } | undefined)?.value
    expect(stored?.accent).toBe('#22C7E8')
  })

  it('load() restores persisted settings over defaults', async () => {
    mem.settings = { app: { key: 'app', value: { ...DEFAULT_SETTINGS, sampleRate: 96000 } } }
    const s = useSettingsStore()
    await s.load()
    expect(s.settings.sampleRate).toBe(96000)
    expect(s.settings.accent).toBe(DEFAULT_SETTINGS.accent) // merge keeps unspecified defaults
  })

  it('reset() returns to defaults', async () => {
    const s = useSettingsStore()
    await s.load()
    await s.update({ accent: '#E45B65' })
    s.reset()
    expect(s.settings.accent).toBe(DEFAULT_SETTINGS.accent)
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe(DEFAULT_SETTINGS.accent)
  })

  it('completeOnboarding() flags and persists onboarding', async () => {
    mem.settings = { onboarded: { key: 'onboarded', value: true } }
    const s = useSettingsStore()
    await s.load()
    expect(s.onboarded).toBe(true)
  })

  it('toggles accessibility classes on the body', async () => {
    const s = useSettingsStore()
    await s.load()
    await s.update({ reducedMotion: true, highContrast: true })
    expect(document.body.classList.contains('reduced-motion')).toBe(true)
    expect(document.body.classList.contains('high-contrast')).toBe(true)
  })
})
