// All calls to the AI provider live in this file.
const API = 'https://generativelanguage.googleapis.com/v1beta'

// Free-tier limits of Gemini Decision 2 for the user's key (2026-12-18). Change them when the limits change.
export const REQUESTS_PER_MINUTE = 150 // the user's AI Studio page; Google's docs say 200
export const TOKENS_PER_MINUTE = 45_000 // 90% of the 50,000 in Google's docs

// Picture detail. User test on 2024 (2026-12-18): 48 of 48 right at low, 437 tokens per picture.
const RESOLUTION = 'low'

// Google is busy (5xx) or said "too many requests" (429): worth trying again after retryDelay milliseconds.
export class TryLater extends Error {
  retryDelay: number
  busy: boolean
  constructor(message: string, retryDelay: number, busy: boolean) {
    super(message)
    this.retryDelay = retryDelay
    this.busy = busy
  }
}

// Google's safety filters blocked the request. findType skips that question; findTopics skips its whole batch.
export class Blocked extends Error {}
const SAFETY_CODES = ['safety', 'prohibited_content', 'blocklist', 'image_safety', 'content_blocked']

// Throws an Error with a message for the user if the key doesn't work.
// Listing models generates nothing, so passing only proves that the key exists.
export async function checkKey(key: string) {
  let response: Response
  try {
    response = await fetch(`${API}/models?pageSize=1`, {
      headers: { 'x-goog-api-key': key },
    })
  } catch {
    throw new Error("Couldn't reach Google. Check your connection and paste the key again.")
  }

  if (response.status === 400 || response.status === 401) {
    throw new Error("This key isn't valid. If you just created it, wait a minute and try again.")
  }
  if (!response.ok) {
    const body = await response.json()
    throw new Error(body.error.message)
  }
}

function toBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    // The result looks like "data:image/jpeg;base64,AAAA". Google wants only the part after the comma.
    reader.onload = () => resolve((reader.result as string).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// Reads Google's answer. Throws TryLater for 429 per minute and 5xx, a plain Error for the daily limit and
// other errors, Blocked for a safety error code. Shared by findType and findTopics.
async function readBody(response: Response) {
  const body = await response.json().catch(() => null)
  const message = body?.error?.message ?? `Google error ${response.status}.`
  if (response.status === 429) {
    // A daily limit won't pass by waiting, so it's a plain error that stops the run.
    const quotas = body?.error?.details?.flatMap((detail: { violations?: { quotaId?: string }[] }) => detail.violations ?? [])
    if (quotas?.some((quota: { quotaId?: string }) => quota.quotaId?.includes('PerDay'))) {
      throw new Error(`Today's free limit is used up. It resets around 1 pm India time. ${message}`)
    }
  }
  // Google puts the wait, such as "37s", in a RetryInfo detail.
  const retry = body?.error?.details?.find((detail: { retryDelay?: string }) => detail.retryDelay)
  const retryDelay = retry ? parseFloat(retry.retryDelay) * 1000 : undefined
  if (response.status === 429) throw new TryLater(message, retryDelay ?? 60_000, false)
  if (response.status >= 500) throw new TryLater(message, retryDelay ?? 30_000, true)
  if (response.status === 400 && SAFETY_CODES.includes(body?.error?.code)) throw new Blocked(message)
  if (!response.ok) throw new Error(message)
  return body
}

// Asks Gemini Decision 2 whether the question in the picture has answer choices or a number answer.
export async function findType(key: string, picture: Blob) {
  const request = {
    model: 'gemini-decision-2',
    input: [{ type: 'image', data: await toBase64(picture), mime_type: 'image/jpeg', resolution: RESOLUTION }],
    questions: {
      type: {
        type: 'choice',
        instructions:
          'The image is one question from a physics, chemistry or maths exam. Does the student pick one of the printed answer choices, or write a number?',
        criteria: {
          options:
            'The question ends with answer choices to pick from, labelled (1) to (4), (a) to (d) or (A) to (D). They can be pictures, such as graphs or circuits.',
          number:
            'There are no answer choices at the end. The student works out a number, often shown by a blank line or dots, such as "the value of x is ____".',
        },
      },
    },
  }

  let response: Response
  try {
    response = await fetch(`${API}/decisions`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
  } catch {
    throw new Error("Couldn't reach Google. Check your connection.")
  }

  const body = await readBody(response)

  const answer = body.answers.type
  return {
    type: answer.choice as 'options' | 'number',
    probability: answer.confidence as number,
    tokens: body.usage.total_input_tokens as number,
  }
}

// Asks Gemini Flash-Lite for the topic of each question, all pictures in one request (about 40).
// known: topic names found so far, so the same topic gets the same name. Returns topics (id -> topic; missing ids are left out) and the request's prompt tokens.
export async function findTopics(key: string, items: { id: string; chapter: string; picture: Blob }[], known: string[]) {
  const prompt =
    'Each picture is one question from a JEE physics, chemistry or maths exam, labelled with its id and chapter. ' +
    'For each, give the topic a student should revise: 2 to 5 words, the usual textbook name, narrower than the chapter ' +
    '(such as "Projectile motion"). Don\'t solve the questions. Give questions on the same topic the same name.' +
    (known.length > 0 ? ` Reuse one of these names when it fits: ${known.join('; ')}.` : '')
  const parts: object[] = [{ text: prompt }]
  for (const item of items) {
    parts.push({ text: `Question ${item.id} (chapter: ${item.chapter})` })
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: await toBase64(item.picture) } })
  }
  const request = {
    contents: [{ parts }],
    generationConfig: {
      media_resolution: 'MEDIA_RESOLUTION_LOW',
      thinkingConfig: { thinkingLevel: 'minimal' },
      responseFormat: {
        text: {
          mimeType: 'APPLICATION_JSON',
          schema: {
            type: 'object',
            required: ['topics'],
            properties: {
              topics: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['id', 'topic'],
                  properties: { id: { type: 'string', enum: items.map(({ id }) => id) }, topic: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    },
  }

  let response: Response
  try {
    response = await fetch(`${API}/models/gemini-3.5-flash-lite:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
  } catch {
    throw new Error("Couldn't reach Google. Check your connection.")
  }

  const body = await readBody(response)
  const candidate = body.candidates?.[0]
  if (body.promptFeedback?.blockReason || SAFETY_CODES.includes(candidate?.finishReason?.toLowerCase())) {
    throw new Blocked(`Blocked by Google's safety filters (${body.promptFeedback?.blockReason ?? candidate.finishReason}).`)
  }
  let topics: { id: string; topic: string }[]
  try {
    topics = JSON.parse(candidate.content.parts[0].text).topics
  } catch {
    throw new Error("The AI's answer couldn't be read.")
  }
  const ids = items.map(({ id }) => id)
  return {
    topics: Object.fromEntries(topics.filter(({ id, topic }) => ids.includes(id) && topic).map(({ id, topic }) => [id, topic.trim()])) as Record<string, string>,
    tokens: (body.usageMetadata?.promptTokenCount ?? 0) as number,
  }
}
