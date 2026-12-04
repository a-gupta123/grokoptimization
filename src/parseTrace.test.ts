import { describe, expect, it } from 'vitest'
import { parseTrace } from './parseTrace'

describe('run trace', () => {
  it('keeps tool use, token counts, and an unstable prefix for the optimizer', () => {
    const parsed = parseTrace(
      JSON.stringify({
        task: 'Summarize the incident',
        input: 'incidents/today.md',
        outputRequirements: 'Five lines.',
        finalResult: 'The API is down.',
        steps: [
          {
            action: 'Read the incident file',
            prefixStable: false,
            tokens: { newInput: 40, cacheReads: 0, cacheWrites: 8000, output: 20 },
            toolCalls: [
              {
                name: 'read_file',
                arguments: { path: 'incidents/today.md' },
                result: 'title',
                resultChars: 2400,
                usedLater: false,
              },
            ],
          },
        ],
      }),
    )
    expect(parsed?.ok).toBe(true)
    if (!parsed?.ok) return
    expect(parsed.trace.steps[0].prefixStable).toBe(false)
    expect(parsed.trace.steps[0].tokens).toMatchObject({ newInput: 40, cacheWrites: 8000 })
    expect(parsed.trace.steps[0].toolCalls[0]).toMatchObject({
      name: 'read_file',
      resultChars: 2400,
      usedLater: false,
    })
    expect(parsed.trace.findings.map((finding) => finding.kind)).toEqual(['unused-result', 'cold-prefix'])
  })
})
