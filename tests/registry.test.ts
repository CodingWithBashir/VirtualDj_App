import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
import { ROUTE_REGISTRY } from '../src/router/registry'

const VALID_STATUSES = ['NOT STARTED', 'DESIGNED', 'IN DEVELOPMENT', 'IMPLEMENTED', 'TESTED', 'BLOCKED', 'DEFERRED']

describe('route registry integrity', () => {
  it('contains the full spec registry (366 routes)', () => {
    expect(ROUTE_REGISTRY.length).toBe(366)
  })
  it('has unique paths and names', () => {
    const paths = new Set(ROUTE_REGISTRY.map(r => r.path))
    const names = new Set(ROUTE_REGISTRY.map(r => r.name))
    expect(paths.size).toBe(ROUTE_REGISTRY.length)
    expect(names.size).toBe(ROUTE_REGISTRY.length)
  })
  it('uses valid feature statuses and non-empty descriptions', () => {
    for (const r of ROUTE_REGISTRY) {
      expect(VALID_STATUSES).toContain(r.status)
      expect(r.description.length).toBeGreaterThan(0)
      expect(r.title.length).toBeGreaterThan(0)
      expect(['specific', 'generic']).toContain(r.view)
    }
  })
  it('every lazy view import in the router resolves to an existing file (no dead views)', () => {
    const src = readFileSync(resolve(here, '../src/router/index.ts'), 'utf8')
    const imports = [...src.matchAll(/import\('\.\.\/views\/([A-Za-z]+\.vue)'\)/g)].map(m => m[1])
    expect(imports.length).toBeGreaterThan(0)
    for (const file of new Set(imports)) {
      expect(existsSync(resolve(here, '../src/views', file)), `missing view file: ${file}`).toBe(true)
    }
  })
  it('implemented specific routes are covered by the SPECIFIC map', () => {
    const src = readFileSync(resolve(here, '../src/router/index.ts'), 'utf8')
    for (const r of ROUTE_REGISTRY.filter(r => r.status === 'IMPLEMENTED' && r.view === 'specific')) {
      expect(src.includes(`'${r.name}'`), `implemented route not mapped to a real view: ${r.name}`).toBe(true)
    }
  })
})
