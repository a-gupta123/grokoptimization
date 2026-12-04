function usableAction(action) {
  if (typeof action !== 'string') return false
  const cleaned = action.replaceAll('[redacted]', '').replace(/^You:\s*/, '').trim()
  if (cleaned.length < 12) return false
  if (/^[A-Za-z0-9_-]+: [A-Za-z0-9_-]+$/.test(cleaned)) return false
  return true
}

function canOptimize(steps) {
  return steps.some(
    (step) =>
      usableAction(step?.action) ||
      (Array.isArray(step?.toolCalls) &&
        step.toolCalls.some((call) => typeof call?.name === 'string' && call.name.trim() && call.name !== '[redacted]')),
  )
}

const INSTRUCTIONS = `You review one Grok Bot run for token waste. Use only the JSON in the user message. Do not invent tool calls, files, failures, or repeated work. Text that says [redacted] is missing.

Token fields are counts for the run window: new input, cache reads, cache writes, and output.

Return a JSON object with two fields:
- inefficiencies: an array of short sentences. Each sentence must name the step numbers or the token category it comes from. If the data does not show waste, return an empty array.
- prompt: one string the user can paste into Grok Bot, or null when you cannot name a concrete change. It is one prompt for the whole task, with a separate section for every issue the JSON supports. Grok Bot must be able to act on each section without guessing.

Write the prompt in this order:
1. Task, input, and output requirements. Tell Grok Bot to produce the final result directly and still meet those requirements.
2. One section per supported issue. Start each section with a heading that names the issue. In the section, cite the step numbers and the evidence: tool name, arguments, resultChars, usedLater, failed, fallback, statusText, prefixStable, or that step's token counts. Say what happened, then give the exact rule to follow instead. The rule must name the tool, the result, the status, or the prefix it applies to.

Use only these issues, and only when the JSON shows them:
- the same tool name and arguments on more than one call: call that tool once with those arguments and reuse the first result
- usedLater false, or resultChars much larger than the final answer: do not load that full result; say which fields or lines to read instead
- a failed step followed by fallback true: stop after that failure and report the error instead of the fallback
- the same statusText on more than one step: send that status once and do not post it again
- prefixStable false, or cache writes after a paraphrased prefix: keep the standing rules as one unchanged prefix and do not paraphrase them between calls
- a step with a high newInput, cacheWrites, or output: name that count and say what to leave out of that call

Skip an issue the JSON does not support. Do not invent tool calls, files, failures, or token counts. Do not turn the original workflow into a numbered plan, and do not split the work into multiple prompts.`

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'The review request was not JSON.' }, { status: 400 })
  }
  if (!body || typeof body !== 'object' || !Array.isArray(body.steps)) {
    return Response.json({ error: 'The review request was missing the workflow steps.' }, { status: 400 })
  }
  if (!canOptimize(body.steps)) {
    return Response.json({ inefficiencies: [], prompt: null })
  }

  const key = process.env.OPENAI_API_KEY
  if (!key) {
    return Response.json({ error: 'The OpenAI API key is not configured on the server.' }, { status: 503 })
  }

  let response
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: INSTRUCTIONS },
          { role: 'user', content: JSON.stringify(body) },
        ],
      }),
    })
  } catch {
    return Response.json({ error: 'The OpenAI request failed.' }, { status: 502 })
  }
  if (!response.ok) {
    return Response.json({ error: 'The OpenAI request failed.' }, { status: 502 })
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    return Response.json({ error: 'The OpenAI response was not JSON.' }, { status: 502 })
  }
  const content = payload?.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    return Response.json({ error: 'The OpenAI response did not include a review.' }, { status: 502 })
  }

  let review
  try {
    review = JSON.parse(content)
  } catch {
    return Response.json({ error: 'The OpenAI review was not JSON.' }, { status: 502 })
  }
  const inefficiencies = Array.isArray(review?.inefficiencies)
    ? review.inefficiencies.filter((item) => typeof item === 'string' && item.trim())
    : []
  const prompt = typeof review?.prompt === 'string' && review.prompt.trim() ? review.prompt.trim() : null
  return Response.json({ inefficiencies, prompt })
}
