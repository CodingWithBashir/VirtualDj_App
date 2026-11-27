import { describe, it, expect } from 'vitest'
import { formatTime, formatBpm, DECK_IDS } from '../src/types'

describe('formatTime', () => {
  it('formats minutes:seconds', () => {
    expect(formatTime(0)).toBe('0:00')
    expect(formatTime(59.4)).toBe('0:59')
    expect(formatTime(75)).toBe('1:15')
    expect(formatTime(600)).toBe('10:00')
  })
  it('floors partial seconds', () => {
    expect(formatTime(61.9)).toBe('1:01')
  })
})

describe('formatBpm', () => {
  it('formats bpm with one decimal', () => {
    expect(formatBpm(128.04)).toBe('128.0')
    expect(formatBpm(174.96)).toBe('175.0')
  })
  it('returns a dash for unknown bpm', () => {
    expect(formatBpm(null)).toBe('—')
    expect(formatBpm(0)).toBe('—')
  })
})

describe('DECK_IDS', () => {
  it('exposes the four canonical decks', () => {
    expect(DECK_IDS).toEqual(['A', 'B', 'C', 'D'])
  })
})
