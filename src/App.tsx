import { useEffect, useRef, useState } from 'react'
import sampleUsage from '../fixtures/sample/personal-unified-usage.csv?raw'
import sampleTrace from '../fixtures/sample/transcript.json?raw'
import { buildOptimizeRequest, canOptimize } from './optimizeRequest'
import { parseTrace } from './parseTrace'
import {
  compareSteps,
  defaultSuccessCheck,
  loadSavedTasks,
  redactAccounts,
  sameSuccessCheck,
  saveAnalyzedRun,
  tokenDelta,
  type SavedRun,
  type SavedTask,
  type StoredTokens,
} from './savedRuns'
import {
  parseUsageExport,
  usageFromCsv,
  summarizeWindow,
  TOKEN_FIELDS,
  type TokenRollup,
  type UsageEvent,
} from './parseUsage'
import './App.css'

export const RUN_TRACE_PROMPT = `Reply with one JSON object and no other text. Describe the run you just finished. Use null for anything you do not know. Do not guess, and do not replace a tool name, argument, or result with [redacted].

{
  "task": null,
  "input": null,
  "outputRequirements": null,
  "start": null,
  "end": null,
  "finalResult": null,
  "steps": [
    {
      "action": null,
      "failed": null,
      "error": null,
      "fallback": null,
      "statusText": null,
      "prefixStable": null,
      "tokens": { "newInput": null, "cacheReads": null, "cacheWrites": null, "output": null },
      "toolCalls": [
        { "name": null, "arguments": null, "result": null, "resultChars": null, "usedLater": null }
      ]
    }
  ]
}

task is the task you were given. input is the input for that task. outputRequirements is what the answer had to contain and how it had to be shaped. finalResult is the run's final answer.
steps is every step in order. action is what you did. failed is true when the step failed. error is the failure text. fallback is true when the step was a second attempt after a failure. statusText is the status you posted, or null when the step was not a status update.
prefixStable is true when this model call reused the same prompt prefix as an earlier call, false when the prefix was paraphrased, and null when you do not know.
tokens is that model call's counts: new input, cache reads, cache writes, and output. Use null for a count you do not know.
Each toolCalls item is one tool call on that step. name is the tool name. arguments is the exact arguments. result is the result. When the result is longer than 500 characters, put the first 500 characters in result and the full length in resultChars. usedLater is true when a later step used that result, false when the result was discarded, and null when you do not know.
start and end are the run's start and end, each with a timezone offset, such as 2026-11-24T20:28:00-05:00. Use null when a time is unknown.`

const PREVIEW_LIMIT = 100

function UsageTable({ events }: { events: UsageEvent[] }) {
  return (
    <div className="table-wrap">
      <table className="usage-table">
        <thead>
          <tr>
            <th className="billing-id">Billing item</th>
            <th className="event-time">Event time</th>
            <th>Product</th>
            {TOKEN_FIELDS.map((field) => (
              <th key={field.key}>{field.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((event, index) => (
            <tr key={`${event.billingItemId}-${event.eventTime}-${index}`}>
              <td className="billing-id" title={event.billingItemId || undefined}>
                {event.billingItemId || '—'}
              </td>
              <td className="event-time">{event.eventTime}</td>
              <td>{event.product}</td>
              {TOKEN_FIELDS.map((field) => (
                <td key={field.key}>{event.tokens[field.key] ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function findingTitle(kind: 'repeated-lookup' | 'failed-fallback' | 'repeated-status' | 'unused-result' | 'cold-prefix') {
  if (kind === 'repeated-lookup') return 'Repeated lookup'
  if (kind === 'failed-fallback') return 'Failed action with a fallback'
  if (kind === 'unused-result') return 'Unused tool result'
  if (kind === 'cold-prefix') return 'Unstable prompt prefix'
  return 'Repeated status update'
}

function formatCount(value: number | null) {
  return value == null ? '—' : value.toLocaleString('en-US')
}

function formatDelta(left: number | null, right: number | null) {
  const delta = tokenDelta(left, right)
  if (delta == null) return '—'
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta.toLocaleString('en-US')}`
}

function runLabel(run: SavedRun) {
  const when = new Date(run.savedAt)
  const time = Number.isNaN(when.getTime()) ? run.savedAt : when.toLocaleString()
  return `${time} · ${run.passed ? 'passed' : 'did not pass'}`
}

function taskHeading(task: string) {
  const trimmed = task.trim()
  if (trimmed.length <= 140) return trimmed
  return `${trimmed.slice(0, 140)}…`
}

const TOKEN_ROWS: { label: string; key: keyof StoredTokens }[] = [
  { label: 'Total tokens', key: 'total' },
  { label: 'New input', key: 'newInput' },
  { label: 'Output', key: 'output' },
  { label: 'Cache reads', key: 'cacheReads' },
  { label: 'Cache writes', key: 'cacheWrites' },
  { label: 'Matched billing rows', key: 'rows' },
]

function TokenFigure({ label, rollup }: { label: string; rollup: TokenRollup }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {rollup.value == null ? '—' : rollup.value.toLocaleString('en-US')}
        {rollup.missingRows > 0 && (
          <span className="missing">
            {rollup.missingRows} {rollup.missingRows === 1 ? 'row is' : 'rows are'} missing this count
          </span>
        )}
      </dd>
    </div>
  )
}

function RunComparison({ left, right }: { left: SavedRun; right: SavedRun }) {
  const stepChanges = compareSteps(left.steps, right.steps)
  const unchanged = stepChanges.find((change) => change.kind === 'unchanged')
  return (
    <div className="comparison">
      <h4>Token usage</h4>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Measure</th>
              <th>Run A</th>
              <th>Run B</th>
              <th>B − A</th>
            </tr>
          </thead>
          <tbody>
            {TOKEN_ROWS.map((row) => (
              <tr key={row.key}>
                <td>{row.label}</td>
                <td>
                  {formatCount(left.tokens[row.key])}
                  {row.key === 'total' && left.tokens.missingRows > 0 ? ' (incomplete)' : ''}
                </td>
                <td>
                  {formatCount(right.tokens[row.key])}
                  {row.key === 'total' && right.tokens.missingRows > 0 ? ' (incomplete)' : ''}
                </td>
                <td>{formatDelta(left.tokens[row.key], right.tokens[row.key])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h4>Step changes</h4>
      <p>
        {unchanged?.kind === 'unchanged' ? `${unchanged.count} steps are the same.` : 'No steps are the same.'}
      </p>
      {stepChanges.every((change) => change.kind === 'unchanged') ? (
        <p>No step changes.</p>
      ) : (
        <ul className="findings">
          {stepChanges.map((change, index) => {
            if (change.kind === 'unchanged') return null
            if (change.kind === 'changed') {
              return (
                <li key={`${change.fromStep}-${change.toStep}-${index}`}>
                  Step {change.fromStep} in run A changed at step {change.toStep} in run B.
                  <span className="step-diff">A: {change.before}</span>
                  <span className="step-diff">B: {change.after}</span>
                </li>
              )
            }
            if (change.kind === 'removed') {
              return (
                <li key={`removed-${change.step}-${index}`}>
                  Step {change.step} is only in run A. {change.text}
                </li>
              )
            }
            return (
              <li key={`added-${change.step}-${index}`}>
                Step {change.step} is only in run B. {change.text}
              </li>
            )
          })}
        </ul>
      )}
      <h4>Success check</h4>
      {sameSuccessCheck(left, right) ? (
        <p>
          {`Both runs use the same success check: ${left.successCheck} Run A ${left.passed ? 'passed' : 'did not pass'}. Run B ${right.passed ? 'passed' : 'did not pass'}.`}
        </p>
      ) : (
        <p>
          These runs were not judged on the same success check. Run A used “{left.successCheck}” and{' '}
          {left.passed ? 'passed' : 'did not pass'}. Run B used “{right.successCheck}” and{' '}
          {right.passed ? 'passed' : 'did not pass'}.
        </p>
      )}
    </div>
  )
}

function App() {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'selected'>('idle')
  const [copiedFinding, setCopiedFinding] = useState<string | null>(null)
  const [usageName, setUsageName] = useState('')
  const [usageText, setUsageText] = useState('')
  const [traceText, setTraceText] = useState('')
  const [fileKey, setFileKey] = useState(0)
  const [usageDrag, setUsageDrag] = useState(false)
  const [savedTasks, setSavedTasks] = useState<SavedTask[]>([])
  const [loadingSavedRuns, setLoadingSavedRuns] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [passed, setPassed] = useState<boolean | null>(null)
  const [checkDraft, setCheckDraft] = useState('')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [compareChoice, setCompareChoice] = useState<Record<string, { left: string; right: string }>>({})
  const [optimizeBusy, setOptimizeBusy] = useState(false)
  const [optimizeError, setOptimizeError] = useState<string | null>(null)
  const [optimizeReview, setOptimizeReview] = useState<{ inefficiencies: string[]; prompt: string | null } | null>(
    null,
  )
  const [optimizeCopied, setOptimizeCopied] = useState(false)

  const usage = usageText.trim() ? parseUsageExport(usageText) : null
  const trace = parseTrace(traceText)
  const preview = usage?.ok ? usage.events.slice(0, PREVIEW_LIMIT) : []
  const matched = usage?.ok ? usageFromCsv(usage.events) : null
  const matchedPreview = matched?.ok ? matched.events.slice(0, PREVIEW_LIMIT) : []
  const windowUsage = matched?.ok ? summarizeWindow(matched.events) : null
  const taskKey = trace?.ok ? (redactAccounts(trace.trace.task ?? '').trim() || null) : null
  const savedTask = taskKey ? savedTasks.find((item) => item.task === taskKey) : undefined
  const successCheck = savedTask?.successCheck ?? checkDraft
  const usingSample = usageText === sampleUsage && traceText.trim() === sampleTrace.trim()

  useEffect(() => {
    let active = true
    loadSavedTasks().then(
      (tasks) => {
        if (!active) return
        setSavedTasks(tasks)
        setLoadingSavedRuns(false)
      },
      () => {
        if (!active) return
        setLoadError('Saved runs could not be loaded from this browser.')
        setLoadingSavedRuns(false)
      },
    )
    return () => { active = false }
  }, [])

  useEffect(() => {
    setCopiedFinding(null)
    setPassed(null)
    setSaveError(null)
    setSaveMessage(null)
    setOptimizeError(null)
    setOptimizeReview(null)
    setOptimizeCopied(false)
    if (trace?.ok) {
      setCheckDraft(defaultSuccessCheck(trace.trace.outputRequirements))
    }
  }, [traceText])

  function selectPrompt(selector: string) {
    const prompt = document.querySelector(selector)
    if (!prompt) return
    const range = document.createRange()
    range.selectNodeContents(prompt)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }

  async function copyText(text: string, selector: string) {
    let copied = false
    try {
      const write = navigator.clipboard
        .writeText(text)
        .then(() => true)
        .catch(() => false)
      copied = await Promise.race([
        write,
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 300)),
      ])
    } catch {
      copied = false
    }
    if (!copied) selectPrompt(selector)
    return copied
  }

  async function copyPrompt() {
    const copied = await copyText(RUN_TRACE_PROMPT, '.run-trace-prompt')
    setCopyState(copied ? 'copied' : 'selected')
  }

  function onUsageFile(file: File | undefined) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setUsageName(file.name)
      setUsageText(typeof reader.result === 'string' ? reader.result : '')
    }
    reader.readAsText(file)
  }

  const onUsageFileRef = useRef(onUsageFile)
  onUsageFileRef.current = onUsageFile

  useEffect(() => {
    function hasFiles(event: DragEvent) {
      return [...(event.dataTransfer?.types ?? [])].includes('Files')
    }

    function onDragEnter(event: DragEvent) {
      if (!hasFiles(event)) return
      event.preventDefault()
      setUsageDrag(true)
    }

    function onDragOver(event: DragEvent) {
      if (!hasFiles(event)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }

    function onDragLeave(event: DragEvent) {
      if (
        event.clientX > 0 &&
        event.clientY > 0 &&
        event.clientX < window.innerWidth &&
        event.clientY < window.innerHeight
      ) {
        return
      }
      setUsageDrag(false)
    }

    function onDrop(event: DragEvent) {
      if (!hasFiles(event)) return
      event.preventDefault()
      setUsageDrag(false)
      onUsageFileRef.current(event.dataTransfer?.files?.[0])
    }

    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  async function saveRun() {
    if (!trace?.ok || !taskKey) {
      setSaveError('This trace has no task, so it cannot be saved for a later comparison.')
      return
    }
    if (passed == null) {
      setSaveError('Mark whether this run passed the success check before saving it.')
      return
    }
    if (!successCheck.trim()) {
      setSaveError('Enter the success check this run should be judged against.')
      return
    }
    setSaving(true)
    setSaveError(null)
    setSaveMessage(null)
    let next: SavedTask[]
    try {
      next = await saveAnalyzedRun({
        task: taskKey,
        outputRequirements: trace.trace.outputRequirements,
        successCheck,
        passed,
        start: matched?.ok ? matched.start : '',
        end: matched?.ok ? matched.end : '',
        usage: windowUsage,
        steps: trace.trace.steps,
      })
    } catch {
      setSaveError('The browser could not store this run.')
      return
    } finally {
      setSaving(false)
    }
    setSavedTasks(next)
    setLoadError(null)
    setSaveMessage('Saved. Compare it with another run of this task under Saved runs.')
    setPassed(null)
    const saved = next.find((item) => item.task === taskKey)
    const newest = saved?.runs[saved.runs.length - 1]
    if (saved && newest && saved.runs.length > 1) {
      setCompareChoice((current) => {
        const previous = current[saved.task]
        const stillThere = previous && saved.runs.some((run) => run.id === previous.left) && previous.left !== newest.id
        const left = stillThere ? previous.left : saved.runs[saved.runs.length - 2].id
        return { ...current, [saved.task]: { left, right: newest.id } }
      })
    }
    requestAnimationFrame(() => {
      document.getElementById('saved-runs')?.scrollIntoView({ block: 'start' })
    })
  }

  async function writeOptimization() {
    if (!trace?.ok) return
    setOptimizeBusy(true)
    setOptimizeError(null)
    setOptimizeReview(null)
    setOptimizeCopied(false)
    try {
      const response = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          buildOptimizeRequest({
            task: trace.trace.task,
            input: trace.trace.input,
            outputRequirements: trace.trace.outputRequirements,
            result: trace.trace.result,
            steps: trace.trace.steps,
            findings: trace.trace.findings,
            usage: windowUsage,
          }),
        ),
      })
      const data: unknown = await response.json()
      const record = data && typeof data === 'object' ? (data as { error?: unknown; inefficiencies?: unknown; prompt?: unknown }) : {}
      if (!response.ok) {
        setOptimizeError(typeof record.error === 'string' ? record.error : 'The optimization request failed.')
        return
      }
      setOptimizeReview({
        inefficiencies: Array.isArray(record.inefficiencies)
          ? record.inefficiencies.filter((item): item is string => typeof item === 'string')
          : [],
        prompt: typeof record.prompt === 'string' && record.prompt.trim() ? record.prompt : null,
      })
    } catch {
      setOptimizeError('The optimization request failed.')
    } finally {
      setOptimizeBusy(false)
    }
  }

  function trySample() {
    setUsageName('personal-unified-usage.csv (sanitized sample)')
    setUsageText(sampleUsage)
    setTraceText(sampleTrace.trim())
    setFileKey((key) => key + 1)
    requestAnimationFrame(() => {
      document.getElementById('usage-csv')?.scrollIntoView({ block: 'start' })
    })
  }

  return (
    <main className="prompt-page">
      <h1>Grok run review</h1>
      <section className="how-to">
        <h2>How to use this</h2>
        <p>Review one Grok Bot run against its usage, then paste a tighter prompt back into Grok Bot.</p>
        <ol>
          <li>Run the task in Grok Bot. Copy the prompt under Run trace JSON, send it, and paste the reply. A transcript JSON works too.</li>
          <li>
            Drop the usage events CSV on the page, or choose the file. In Cursor, open{' '}
            <a href="https://cursor.com/dashboard/usage" target="_blank" rel="noreferrer">
              Usage
            </a>
            , set the date range to include the run, and click Export CSV above the events table. The
            file is named personal-unified-usage plus the date. Skip the daily and hourly totals.
          </li>
          <li>The page totals the Grok Bot rows in that CSV, from the earliest event time through the latest.</li>
          <li>When the trace has real actions or tool calls, choose Write an optimization prompt and paste that prompt back into Grok Bot.</li>
          <li>Save the run. After you run the revised prompt, compare the two runs by tokens, step changes, and the same success check.</li>
        </ol>
        <p>To see the layout first, try the sanitized sample. Its text is redacted, so it will not produce an optimization prompt.</p>
      </section>
      <button type="button" className="sample" onClick={trySample}>
        Try the sanitized sample
      </button>

      <section id="saved-runs">
        <h2>Saved runs</h2>
        <p>These stay in this browser. Each saved run is listed below.</p>
        {loadingSavedRuns ? (
          <p>Loading saved runs…</p>
        ) : loadError ? (
          <p className="note bad">{loadError}</p>
        ) : savedTasks.length === 0 ? (
          <p>No analyzed runs are saved in this browser yet.</p>
        ) : (
          savedTasks.map((item) => {
            const choice = compareChoice[item.task] ?? {
              left: item.runs[0]?.id ?? '',
              right: item.runs[1]?.id ?? item.runs[0]?.id ?? '',
            }
            const left = item.runs.find((run) => run.id === choice.left)
            const right = item.runs.find((run) => run.id === choice.right)
            const comparable =
              left &&
              right &&
              left.id !== right.id &&
              left.tokens &&
              right.tokens &&
              Array.isArray(left.steps) &&
              Array.isArray(right.steps)
            return (
              <div key={item.task} className="saved-task">
                <h3>{taskHeading(item.task)}</h3>
                <p>{item.runs.length === 1 ? '1 saved run' : `${item.runs.length} saved runs`}.</p>
                <ul className="saved-run-list">
                  {item.runs.map((run) => (
                    <li key={run.id}>
                      {runLabel(run)}
                      {run.tokens ? ` · ${formatCount(run.tokens.total)} total tokens` : ''}
                    </li>
                  ))}
                </ul>
                {item.runs.length < 2 ? (
                  <p>Save another run of this task to compare it.</p>
                ) : (
                  <>
                    <div className="compare-picks">
                      <label className="trace-field">
                        Run A
                        <select
                          value={choice.left}
                          onChange={(event) =>
                            setCompareChoice((current) => ({
                              ...current,
                              [item.task]: { ...choice, left: event.target.value },
                            }))
                          }
                        >
                          {item.runs.map((run) => (
                            <option key={run.id} value={run.id}>
                              {runLabel(run)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="trace-field">
                        Run B
                        <select
                          value={choice.right}
                          onChange={(event) =>
                            setCompareChoice((current) => ({
                              ...current,
                              [item.task]: { ...choice, right: event.target.value },
                            }))
                          }
                        >
                          {item.runs.map((run) => (
                            <option key={run.id} value={run.id}>
                              {runLabel(run)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {comparable && (
                      <RunComparison left={left} right={right} />
                    )}
                  </>
                )}
              </div>
            )
          })
        )}
      </section>


      <section id="usage-csv">
        <h2>Usage events CSV</h2>
        <p>From Cursor:</p>
        <ol>
          <li>
            Open{' '}
            <a href="https://cursor.com/dashboard/usage" target="_blank" rel="noreferrer">
              cursor.com/dashboard/usage
            </a>
            .
          </li>
          <li>Set the date range so it includes the Grok Bot run.</li>
          <li>Click Export CSV above the events table.</li>
          <li>
            Drop that file on the box below, or choose it. It is named personal-unified-usage plus the
            date, and it lists each event with Event Time, Product, and token counts.
          </li>
        </ol>
        <p>
          If the account is billed on Grok instead, export the usage events from{' '}
          <a href="https://grok.com/dashboard/usage" target="_blank" rel="noreferrer">
            grok.com/dashboard/usage
          </a>
          . Skip the daily totals and hourly totals downloads.
        </p>
        <label className={usageDrag ? 'file-field dropping' : 'file-field'}>
          <span>{usageName || 'Drop the downloaded CSV here, or choose a file'}</span>
          <input
            key={fileKey}
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => onUsageFile(event.target.files?.[0])}
          />
        </label>
        {usage && !usage.ok && <p className="note bad">{usage.error}</p>}
        {usage?.ok && (
          <>
            <p className="note ok">
              {usageName || 'Usage CSV'}: {usage.events.length} usage{' '}
              {usage.events.length === 1 ? 'event' : 'events'}.
              {usage.events.length > preview.length
                ? ` Showing the first ${preview.length}.`
                : ''}
              {usingSample ? ' Sanitized sample, not a live usage export.' : ''}
            </p>
            <UsageTable events={preview} />
          </>
        )}
      </section>

      <section>
        <h2>Run trace JSON</h2>
        <p>
          Paste the transcript JSON, or send the prompt below and paste that reply.
          The reply should name each tool call, say whether its result was used,
          and include the token counts and whether the prompt prefix stayed stable.
        </p>
        <pre className="prompt-text run-trace-prompt">{RUN_TRACE_PROMPT}</pre>
        <button type="button" onClick={copyPrompt}>
          {copyState === 'copied'
            ? 'Copied'
            : copyState === 'selected'
              ? 'Prompt selected'
              : 'Copy prompt'}
        </button>
        <label className="trace-field">
          Run trace JSON
          <textarea
            value={traceText}
            onChange={(event) => setTraceText(event.target.value)}
            placeholder='{"task": null, "input": null, "outputRequirements": null, "steps": [], "finalResult": null}'
            spellCheck={false}
          />
        </label>
        {trace && !trace.ok && <p className="note bad">{trace.error}</p>}
        {trace?.ok && (
          <div className="review">
            <h3>Task</h3>
            <p>{trace.trace.task ?? 'No task in this trace.'}</p>
            <h3>Workflow</h3>
            {trace.trace.steps.length > 0 ? (
              <ol className="workflow">
                {trace.trace.steps.map((step) => (
                  <li key={step.number} value={step.number}>
                    <p>
                      <span className="step-label">Action.</span> {step.action ?? 'Not in this trace.'}
                    </p>
                    <p>
                      <span className="step-label">Tool calls.</span>{' '}
                      {step.toolCalls.length === 0
                        ? 'Not in this trace.'
                        : step.toolCalls.map((call, index) => (
                            <span key={`${step.number}-${index}`} className="tool-call">
                              {call.name ?? 'Unnamed tool'}. Arguments: {call.arguments ?? 'not in this trace'}.
                              Result: {call.result ?? 'not in this trace'}.
                              {call.resultChars != null ? ` ${call.resultChars.toLocaleString('en-US')} characters.` : ''}
                              {call.usedLater === false ? ' Later steps did not use this result.' : ''}
                            </span>
                          ))}
                    </p>
                    <p>
                      <span className="step-label">Result.</span> {step.result ?? 'Not in this trace.'}
                    </p>
                    {step.tokens && (
                      <p>
                        <span className="step-label">Tokens.</span> New input {step.tokens.newInput ?? '—'}, cache
                        reads {step.tokens.cacheReads ?? '—'}, cache writes {step.tokens.cacheWrites ?? '—'}, output{' '}
                        {step.tokens.output ?? '—'}.
                        {step.prefixStable === false ? ' The prompt prefix was paraphrased.' : ''}
                      </p>
                    )}
                    {!step.tokens && step.prefixStable === false && (
                      <p>The prompt prefix was paraphrased.</p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p>No workflow steps in this trace.</p>
            )}
            <h3>Findings</h3>
            {trace.trace.findings.length > 0 ? (
              <ul className="findings">
                {trace.trace.findings.map((finding) => {
                  const findingId = `${finding.kind}-${finding.steps.join('-')}`
                  return (
                    <li key={findingId}>
                      <span className="step-label">{findingTitle(finding.kind)}.</span> {finding.explanation}
                      <pre className="prompt-text" data-prompt={findingId}>
                        {finding.prompt}
                      </pre>
                      <button
                        type="button"
                        onClick={async () => {
                          const copied = await copyText(finding.prompt, `[data-prompt="${findingId}"]`)
                          setCopiedFinding(copied ? findingId : `${findingId}:selected`)
                        }}
                      >
                        {copiedFinding === findingId
                          ? 'Copied'
                          : copiedFinding === `${findingId}:selected`
                            ? 'Prompt selected'
                            : 'Copy prompt'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p>
                No repeated lookup, failed action with a fallback, or repeated status update is
                supported by this trace.
              </p>
            )}
            <h3>Result</h3>
            <p>{trace.trace.result ?? 'No result in this trace.'}</p>
          </div>
        )}
      </section>

      <section id="analysis">
        <h2>Analysis</h2>
        {usingSample && (
          <p className="note">
            Sample result. These totals come from the Grok Bot rows in the sanitized CSV.
          </p>
        )}
        {!trace?.ok && <p>Paste a trace to review the run.</p>}
        {!usage && <p>Upload the usage events CSV. Totals use the Grok Bot rows in that file.</p>}
        {usage && !usage.ok && <p className="note bad">{usage.error}</p>}
        {matched && !matched.ok && <p className="note bad">{matched.error}</p>}
        {matched?.ok && windowUsage && (
          <>
            <h3>Usage in the run window</h3>
            <dl className="usage-summary">
              <TokenFigure label="Total tokens" rollup={windowUsage.total} />
              <TokenFigure label="New input" rollup={windowUsage.newInput} />
              <TokenFigure label="Cache reads" rollup={windowUsage.cacheReads} />
              <TokenFigure label="Cache writes" rollup={windowUsage.cacheWrites} />
              <TokenFigure label="Output" rollup={windowUsage.output} />
              <div>
                <dt>Matched billing rows</dt>
                <dd>{windowUsage.rows.toLocaleString('en-US')}</dd>
              </div>
            </dl>
            <p className="note">
              {matched.start} through {matched.end}, from the CSV. Repeated billing item ids are kept once.
              {matched.events.length > matchedPreview.length
                ? ` Showing the first ${matchedPreview.length} rows.`
                : ''}
            </p>
            {matchedPreview.length > 0 && <UsageTable events={matchedPreview} />}
          </>
        )}
        {trace?.ok && (
          <div className="save-run">
            <h3>Usage optimization</h3>
            <p>
              OpenAI reads the steps and the token totals, then writes one prompt with a
              section for each issue it can support. Paste that prompt back into Grok Bot. The
              request does not include the CSV, billing item ids, or account ids.
            </p>
            {canOptimize(trace.trace.steps) ? (
              <button type="button" onClick={writeOptimization} disabled={optimizeBusy}>
                {optimizeBusy ? 'Writing prompt…' : 'Write an optimization prompt'}
              </button>
            ) : (
              <p>
                This trace does not include the actions or tool calls needed to find usage waste.
              </p>
            )}
            {optimizeError && <p className="note bad">{optimizeError}</p>}
            {optimizeReview && (
              <>
                {optimizeReview.inefficiencies.length > 0 ? (
                  <ul className="findings">
                    {optimizeReview.inefficiencies.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No concrete token waste was found in this run.</p>
                )}
                {optimizeReview.prompt && (
                  <>
                    <pre className="prompt-text optimize-prompt">{optimizeReview.prompt}</pre>
                    <button
                      type="button"
                      onClick={async () => {
                        const copied = await copyText(optimizeReview.prompt ?? '', '.optimize-prompt')
                        setOptimizeCopied(copied)
                      }}
                    >
                      {optimizeCopied ? 'Copied' : 'Copy prompt'}
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        )}
        {trace?.ok && (
          <div className="save-run">
            <h3>Save this run</h3>
            <p>
              The browser keeps the task, token totals, steps, and whether the run passed. It does
              not keep the CSV, billing item ids, email addresses, or account ids.
            </p>
            <label className="trace-field">
              Success check
              {savedTask ? (
                <textarea value={savedTask.successCheck} readOnly />
              ) : (
                <textarea value={checkDraft} onChange={(event) => setCheckDraft(event.target.value)} />
              )}
            </label>
            {savedTask && (
              <p className="note">Later runs of this task use this same success check.</p>
            )}
            <div className="pass-choice">
              <label>
                <input
                  type="radio"
                  name="passed"
                  checked={passed === true}
                  onChange={() => setPassed(true)}
                />{' '}
                Passed
              </label>
              <label>
                <input
                  type="radio"
                  name="passed"
                  checked={passed === false}
                  onChange={() => setPassed(false)}
                />{' '}
                Did not pass
              </label>
            </div>
            <button type="button" onClick={saveRun} disabled={loadingSavedRuns || saving}>
              {saving ? 'Saving…' : 'Save run'}
            </button>
            {saveError && <p className="note bad">{saveError}</p>}
            {saveMessage && <p className="note ok">{saveMessage}</p>}
          </div>
        )}
      </section>

    </main>
  )
}

export default App
