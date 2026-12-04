import type { Finding, WorkflowStep } from './parseTrace'
import type { WindowUsage } from './parseUsage'
import { redactAccounts } from './savedRuns'

const MAX_STEPS = 40
const MAX_TEXT = 500

export type OptimizeStep = {
  number: number
  action: string | null
  toolCalls: {
    name: string | null
    arguments: string | null
    result: string | null
    resultChars: number | null
    usedLater: boolean | null
  }[]
  result: string | null
  failed: boolean
  fallback: boolean
  statusText: string | null
  prefixStable: boolean | null
  tokens: {
    newInput: number | null
    cacheReads: number | null
    cacheWrites: number | null
    output: number | null
  } | null
}

export type OptimizeUsage = {
  total: number | null
  newInput: number | null
  cacheReads: number | null
  cacheWrites: number | null
  output: number | null
  rows: number
  missingRows: number
}

export type OptimizeRequest = {
  task: string | null
  input: string | null
  outputRequirements: string | null
  result: string | null
  steps: OptimizeStep[]
  findings: { kind: string; explanation: string }[]
  usage: OptimizeUsage | null
}

function clip(value: string | null): string | null {
  if (!value) return null
  const redacted = redactAccounts(value).trim()
  if (!redacted) return null
  return redacted.length > MAX_TEXT ? `${redacted.slice(0, MAX_TEXT)}…` : redacted
}

export function usableAction(action: string | null): boolean {
  if (!action) return false
  const cleaned = action.replaceAll('[redacted]', '').replace(/^You:\s*/, '').trim()
  if (cleaned.length < 12) return false
  if (/^[A-Za-z0-9_-]+: [A-Za-z0-9_-]+$/.test(cleaned)) return false
  return true
}

export function canOptimize(steps: { action: string | null; toolCalls: { name: string | null }[] }[]): boolean {
  return steps.some(
    (step) =>
      usableAction(step.action) ||
      step.toolCalls.some((call) => {
        const name = clip(call.name)
        return !!name && name !== '[redacted]'
      }),
  )
}

export function buildOptimizeRequest(input: {
  task: string | null
  input: string | null
  outputRequirements: string | null
  result: string | null
  steps: WorkflowStep[]
  findings: Finding[]
  usage: WindowUsage | null
}): OptimizeRequest {
  return {
    task: clip(input.task),
    input: clip(input.input),
    outputRequirements: clip(input.outputRequirements),
    result: clip(input.result),
    steps: input.steps.slice(0, MAX_STEPS).map((step) => ({
      number: step.number,
      action: clip(step.action),
      toolCalls: step.toolCalls.slice(0, 8).map((call) => ({
        name: clip(call.name),
        arguments: clip(call.arguments),
        result: clip(call.result),
        resultChars: call.resultChars,
        usedLater: call.usedLater,
      })),
      result: clip(step.result),
      failed: step.failed,
      fallback: step.fallback,
      statusText: clip(step.statusText),
      prefixStable: step.prefixStable,
      tokens: step.tokens,
    })),
    findings: input.findings.map((finding) => ({
      kind: finding.kind,
      explanation: clip(finding.explanation) ?? finding.kind,
    })),
    usage: input.usage
      ? {
          total: input.usage.total.value,
          newInput: input.usage.newInput.value,
          cacheReads: input.usage.cacheReads.value,
          cacheWrites: input.usage.cacheWrites.value,
          output: input.usage.output.value,
          rows: input.usage.rows,
          missingRows: input.usage.total.missingRows,
        }
      : null,
  }
}
