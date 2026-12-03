import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadSavedTasks, saveAnalyzedRun } from './savedRuns'

const legacyKey = 'grokop.analyzed-runs'
const run = {
  task: 'Summarize the incidents',
  outputRequirements: null,
  successCheck: 'Include all open incidents.',
  passed: true,
  start: '2026-11-23T19:43:00Z',
  end: '2026-11-23T19:56:00Z',
  usage: null,
  steps: [],
}

beforeEach(() => {
  const legacy = new Map<string, string>()
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => legacy.get(key) ?? null,
    setItem: (key: string, value: string) => legacy.set(key, value),
    removeItem: (key: string) => legacy.delete(key),
  })
})

afterEach(() => vi.unstubAllGlobals())

describe('saved run database', () => {
  it('loads runs from a new database connection and preserves concurrent saves', async () => {
    await Promise.all([
      saveAnalyzedRun(run),
      saveAnalyzedRun({ ...run, passed: false }),
    ])

    const tasks = await loadSavedTasks()
    expect(tasks).toHaveLength(1)
    expect(tasks[0].runs.map((saved) => saved.passed).sort()).toEqual([false, true])
    expect(localStorage.getItem(legacyKey)).toBeNull()
  })

  it('migrates existing localStorage runs once and keeps them available for comparison', async () => {
    await saveAnalyzedRun(run)
    const legacy = await loadSavedTasks()
    vi.stubGlobal('indexedDB', new IDBFactory())
    localStorage.setItem(legacyKey, JSON.stringify(legacy))

    expect(await loadSavedTasks()).toEqual(legacy)
    expect(localStorage.getItem(legacyKey)).toBeNull()
    await saveAnalyzedRun({ ...run, passed: false })
    expect((await loadSavedTasks())[0].runs).toHaveLength(2)
  })
})
