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
- prompt: one string the user can paste into Grok Bot, or null when you cannot name a concrete change. Write exactly one prompt that does the whole task. Put the task, the input, and the output requirements in that prompt, and fold every token-saving change into the same prompt. Ask for the final result directly. Do not write a numbered list, a sequence of steps, or a plan that tells Grok Bot to work through the run step by step.

Use the run only to decide which waste to prevent. Name the concrete change in the one prompt:
- the same tool name and arguments called more than once: call it once and reuse the result
- a tool result with usedLater false, or a resultChars much larger than the final answer: do not load that full result
- a failed step followed by fallback true: stop and report the failure
- the same statusText posted twice: send that status once
- prefixStable false, or cache writes where the prefix was paraphrased: keep one stable prefix and do not paraphrase it
- a step whose tokens are high: name that step's new input, cache writes, or output and say what to send less of
Do not suggest a change the steps do not support. Do not tell Grok Bot to repeat those steps.`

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
