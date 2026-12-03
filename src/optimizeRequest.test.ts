import { describe, expect, it } from 'vitest'
import { canOptimize, usableAction } from './optimizeRequest'

describe('optimization request', () => {
  it('skips a redacted transcript that only has an automation event', () => {
    expect(usableAction('[redacted]')).toBe(false)
    expect(usableAction('You: [redacted]')).toBe(false)
    expect(usableAction('automation-changed: disabled')).toBe(false)
    expect(
      canOptimize([
        { action: '[redacted]', toolCalls: [] },
        { action: 'automation-changed: disabled', toolCalls: [] },
        { action: 'You: [redacted]', toolCalls: [] },
      ]),
    ).toBe(false)
  })

  it('allows a step that names a tool call', () => {
    expect(
      canOptimize([
        {
          action: 'Read the file twice',
          toolCalls: [{ name: 'read_file' }],
        },
      ]),
    ).toBe(true)
  })
})