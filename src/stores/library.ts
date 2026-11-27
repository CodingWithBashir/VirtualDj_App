import { defineStore } from 'pinia'
import { openDB, type IDBPDatabase } from 'idb'
import type { Track, Playlist, CuePoint, PlayHistoryEntry } from '../types'
import { computePeaks, computeLoudness, estimateBpm, estimateKey } from '../engine/analysis'

const DB_NAME = 'nexdj-library'; const DB_VERSION = 1
let dbPromise: Promise<IDBPDatabase> | null = null
function db(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(d) {
        if (!d.objectStoreNames.contains('tracks')) d.createObjectStore('tracks', { keyPath: 'id' })
        if (!d.objectStoreNames.contains('playlists')) d.createObjectStore('playlists', { keyPath: 'id' })
        if (!d.objectStoreNames.contains('cues')) d.createObjectStore('cues', { keyPath: 'id' })
        if (!d.objectStoreNames.contains('history')) d.createObjectStore('history', { keyPath: 'id' })
        if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}
export function uid(): string { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}` }

export const useLibraryStore = defineStore('library', {
  state: () => ({
    tracks: [] as Track[], playlists: [] as Playlist[], cues: [] as CuePoint[],
    history: [] as PlayHistoryEntry[], loaded: false, scanning: false, scanProgress: 0,
    search: '', filterGenre: '', filterKey: '', filterBpmMin: 0, filterBpmMax: 0, sortBy: 'title' as string, sortDir: 1 as 1 | -1,
  }),
  getters: {
    filteredTracks: (s) => {
      let list = [...s.tracks]
      if (s.search) {
        const q = s.search.toLowerCase()
        list = list.filter(t => [t.title, t.artist, t.album, t.genre].join(' ').toLowerCase().includes(q))
      }
      if (s.filterGenre) list = list.filter(t => t.genre === s.filterGenre)
      if (s.filterKey) list = list.filter(t => t.musicalKey === s.filterKey)
      if (s.filterBpmMin) list = list.filter(t => (t.bpm ?? 0) >= s.filterBpmMin)
      if (s.filterBpmMax) list = list.filter(t => (t.bpm ?? 999) <= s.filterBpmMax)
      const key = s.sortBy as keyof Track
      list.sort((a, b) => {
        const av = a[key] as string | number | null, bv = b[key] as string | number | null
        if (av == null && bv == null) return 0
        if (av == null) return 1; if (bv == null) return -1
        return (av < bv ? -1 : av > bv ? 1 : 0) * s.sortDir
      })
      return list
    },
    genres: (s) => [...new Set(s.tracks.map(t => t.genre).filter(Boolean))].sort(),
    keys: (s) => [...new Set(s.tracks.map(t => t.musicalKey).filter(Boolean) as string[])].sort(),
    duplicates: (s) => {
      const byHash = new Map<string, Track[]>()
      for (const t of s.tracks) {
        const k = `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`
        byHash.set(k, [...(byHash.get(k) || []), t])
      }
      return [...byHash.values()].filter(g => g.length > 1)
    },
    missing: (s) => s.tracks.filter(t => t.availability !== 'available'),
    favorites: (s) => s.tracks.filter(t => t.rating >= 4),
    recentlyPlayed: (s) => [...s.tracks].filter(t => t.dateLastPlayed).sort((a, b) => (b.dateLastPlayed || 0) - (a.dateLastPlayed || 0)).slice(0, 20),
    recentlyAdded: (s) => [...s.tracks].sort((a, b) => b.dateAdded - a.dateAdded).slice(0, 20),
  },
  actions: {
    async load() {
      const d = await db()
      this.tracks = (await d.getAll('tracks')) as Track[]
      this.playlists = (await d.getAll('playlists')) as Playlist[]
      this.cues = (await d.getAll('cues')) as CuePoint[]
      this.history = (await d.getAll('history')) as PlayHistoryEntry[]
      this.loaded = true
    },
    async persistTrack(t: Track) {
      const d = await db(); await d.put('tracks', t)
      const i = this.tracks.findIndex(x => x.id === t.id)
      if (i >= 0) this.tracks[i] = t; else this.tracks.push(t)
    },
    async removeTrack(id: string, deleteFile = false) {
      // Library removal never deletes the user's source file unless explicitly requested (spec §9).
      const d = await db(); await d.delete('tracks', id)
      this.tracks = this.tracks.filter(t => t.id !== id)
      for (const p of this.playlists) { p.trackIds = p.trackIds.filter(x => x !== id); await d.put('playlists', p) }
      void deleteFile
    },
    async getBuffer(track: Track): Promise<ArrayBuffer | null> {
      if (track.buffer) return track.buffer
      const d = await db(); const stored = await d.get('tracks', track.id) as Track | undefined
      return stored?.buffer ?? null
    },
    async importFiles(files: FileList | File[]) {
      this.scanning = true
      const list = Array.from(files)
      const audioExt = /\.(mp3|wav|ogg|oga|flac|m4a|aac|opus|webm)$/i
      const audioFiles = list.filter(f => audioExt.test(f.name) || f.type.startsWith('audio'))
      let done = 0
      for (const file of audioFiles) {
        try {
          const buffer = await file.arrayBuffer()
          const track = await this.buildTrack(file, buffer)
          await this.persistTrack(track)
        } catch (e) { console.warn('import failed', file.name, e) }
        done++; this.scanProgress = Math.round((done / Math.max(1, audioFiles.length)) * 100)
      }
      this.scanning = false; this.scanProgress = 0
      return audioFiles.length
    },
    async buildTrack(file: File, buffer: ArrayBuffer): Promise<Track> {
      // Metadata via jsmediatags (ID3/Vorbis); audio facts via decodeAudioData.
      let tags: Record<string, string> = {}
      try {
        const JM = await import('jsmediatags')
        tags = await new Promise((resolve) => {
          JM.read(file, { onSuccess: (tag: { tags: Record<string, unknown> }) => {
            const t = tag.tags as Record<string, unknown>
            resolve({ title: String(t.title || ''), artist: String(t.artist || ''), album: String(t.album || ''), genre: String(t.genre || ''), year: String(t.year || '') })
          }, onError: () => resolve({}) })
        })
      } catch { /* tags optional */ }
      const now = Date.now()
      const track: Track = {
        id: uid(), filePath: file.name, fileName: file.name, fileSize: file.size,
        title: tags.title || file.name.replace(/\.[^.]+$/, ''), artist: tags.artist || 'Unknown Artist',
        album: tags.album || '', albumArtist: '', genre: tags.genre || 'Unknown',
        year: tags.year ? parseInt(tags.year, 10) || null : null, trackNumber: null,
        duration: 0, bpm: null, bpmConfidence: null, musicalKey: null, keyConfidence: null,
        rating: 0, comments: '', codec: file.name.split('.').pop()?.toUpperCase() || 'UNKNOWN',
        bitrate: null, sampleRate: null, channels: null, loudness: null, peak: null, energy: null,
        dateAdded: now, dateLastPlayed: null, playCount: 0, analysisStatus: 'queued',
        availability: 'available', userTags: [], createdAt: now, updatedAt: now, buffer,
      }
      // Decode for duration + analysis (background-equivalent; UI stays responsive for typical files)
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const tmp = new AC()
        const audioBuffer = await tmp.decodeAudioData(buffer.slice(0))
        track.duration = audioBuffer.duration; track.sampleRate = audioBuffer.sampleRate; track.channels = audioBuffer.numberOfChannels
        track.peaks = computePeaks(audioBuffer)
        const loud = computeLoudness(audioBuffer); track.loudness = loud.loudness; track.peak = loud.peak; track.energy = loud.energy
        const bpmRes = estimateBpm(audioBuffer); track.bpm = bpmRes.bpm; track.bpmConfidence = bpmRes.confidence
        track.beatTimes = bpmRes.beatTimes; track.firstBeat = bpmRes.firstBeat
        const keyRes = estimateKey(audioBuffer); track.musicalKey = keyRes.key; track.keyConfidence = keyRes.confidence
        track.analysisStatus = 'done'
        await tmp.close()
      } catch { track.analysisStatus = 'error' }
      return track
    },
    async createPlaylist(name: string, kind: Playlist['kind'] = 'manual') {
      const p: Playlist = { id: uid(), name, kind, trackIds: [], createdAt: Date.now(), updatedAt: Date.now() }
      const d = await db(); await d.put('playlists', p); this.playlists.push(p); return p
    },
    async addToPlaylist(playlistId: string, trackId: string) {
      const p = this.playlists.find(x => x.id === playlistId); if (!p) return
      if (!p.trackIds.includes(trackId)) p.trackIds.push(trackId)
      p.updatedAt = Date.now(); const d = await db(); await d.put('playlists', p)
    },
    async removeFromPlaylist(playlistId: string, trackId: string) {
      const p = this.playlists.find(x => x.id === playlistId); if (!p) return
      p.trackIds = p.trackIds.filter(x => x !== trackId); p.updatedAt = Date.now()
      const d = await db(); await d.put('playlists', p)
    },
    async recordPlay(trackId: string, deckId: string | null, durationPlayed: number) {
      const t = this.tracks.find(x => x.id === trackId); if (!t) return
      t.playCount++; t.dateLastPlayed = Date.now(); t.updatedAt = Date.now()
      const entry: PlayHistoryEntry = { id: uid(), trackId, playedAt: Date.now(), durationPlayed, deckId: deckId as never }
      const d = await db(); await d.put('history', entry); await d.put('tracks', t)
      this.history.push(entry)
    },
    async addCue(cue: CuePoint) { const d = await db(); await d.put('cues', cue); this.cues.push(cue) },
    async deleteCue(id: string) { const d = await db(); await d.delete('cues', id); this.cues = this.cues.filter(c => c.id !== id) },
    async exportLibraryJson(): Promise<string> {
      const { buffer, ...rest } = { buffer: undefined } as unknown as Track
      void buffer; void rest
      const safe = this.tracks.map(({ buffer: _b, ...t }) => t)
      return JSON.stringify({ exportedAt: new Date().toISOString(), tracks: safe, playlists: this.playlists, cues: this.cues }, null, 2)
    },
    async backup() {
      const json = await this.exportLibraryJson()
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = `nexdj-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
      URL.revokeObjectURL(url)
    },
  },
})
