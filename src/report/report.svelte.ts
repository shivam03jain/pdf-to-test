import { Blocked, findTopics, TryLater } from '../ai'
import { chapterName, extractState } from '../extract/extract.svelte'
import type { Question } from '../extract/question'
import { testState } from '../test/test.svelte'

const PER_REQUEST = 40 // pictures per Flash-Lite request

// The topic run on the report. skipped: ids blocked by Google's safety filters. summary: one line after the run.
// Topics go into question.topic.
export const topicState = $state({ running: false, progress: '', message: '', skipped: [] as string[], summary: '' })

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Sends the test's questions without a topic, 40 per request, one request at a time.
// Names found so far go into the next request. "Try again" calls it again.
export async function findAllTopics(key: string) {
  const todo = testState.questions.filter((question) => question.picture && !question.topic)
  const known = new Set(testState.questions.map(({ topic }) => topic).filter(Boolean))
  Object.assign(topicState, { running: true, message: '', skipped: [], summary: '' })
  let requests = 0 // answered ones
  let tokens = 0
  let pictures = 0
  let failures = 0 // 429 or 5xx in a row; the run stops at 3
  for (let i = 0; i < todo.length; ) {
    const chunk = todo.slice(i, i + PER_REQUEST)
    topicState.progress = `Finding topics: ${i} of ${todo.length} questions done`
    try {
      const items = chunk.map((question) => ({ id: question.id, chapter: chapterName(question.chapter), picture: question.picture!.blob }))
      const { topics, tokens: used } = await findTopics(key, items, [...known])
      requests++
      tokens += used
      pictures += chunk.length
      for (const question of chunk) {
        if (!topics[question.id]) continue
        question.topic = topics[question.id]
        known.add(question.topic)
      }
      failures = 0
      i += PER_REQUEST
    } catch (error) {
      if (error instanceof Blocked) {
        topicState.skipped.push(...chunk.map(({ id }) => id))
        i += PER_REQUEST
        continue
      }
      if (error instanceof TryLater && ++failures < 3) {
        // Wait as long as Google says, counting down, then send the same chunk again.
        const until = Date.now() + error.retryDelay
        while (Date.now() < until) {
          const seconds = Math.ceil((until - Date.now()) / 1000)
          topicState.progress = error.busy ? `Google is busy. Trying again in ${seconds} s` : `Too many requests. Trying again in ${seconds} s`
          await sleep(Math.min(1000, until - Date.now()))
        }
        continue
      }
      Object.assign(topicState, { message: (error as Error).message })
      break
    }
  }
  const found = testState.questions.filter(({ topic }) => topic).length
  const perPicture = Math.round(tokens / Math.max(pictures, 1))
  Object.assign(topicState, {
    running: false,
    progress: '',
    summary: `Topics for ${found} of ${testState.questions.length} questions, ${requests} request${requests === 1 ? '' : 's'}, about ${perPicture} tokens per picture`,
  })
}

// Wrong and unattempted questions by topic, most first. "No topic found" goes last, and only once the run is over.
export function topicGroups(missed: Question[], running: boolean) {
  const byTopic: Record<string, Question[]> = {}
  for (const question of missed) {
    if (!question.topic && running) continue
    ;(byTopic[question.topic] ??= []).push(question)
  }
  return Object.entries(byTopic)
    .map(([topic, questions]) => ({ topic, questions }))
    .sort((a, b) => Number(!a.topic) - Number(!b.topic) || b.questions.length - a.questions.length)
}

// "Kinematics: 7, 13 · COM & Collision: 7", or "7, 13" if the paper has one chapter.
export function names(questions: Question[]) {
  if (!extractState.questions.some(({ chapter }) => chapter > 1)) return questions.map(({ number }) => number).join(', ')
  const chapters = [...new Set(questions.map(({ chapter }) => chapter))]
  return chapters
    .map((chapter) => `${chapterName(chapter)}: ${questions.filter((q) => q.chapter === chapter).map(({ number }) => number).join(', ')}`)
    .join(' · ')
}
