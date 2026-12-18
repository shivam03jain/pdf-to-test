import type { Question } from './question'

// Finds each question's pictures and printed answer. Works on positions only, so it needs no AI and no browser.
// Units: page width = 1000, measured from the top left corner.
export type Box = { x: number; y: number; width: number; height: number }
export type Word = Box & { text: string }
export type PagePositions = { height: number; words: Word[]; images: Box[] }

// chapter counts up each time the numbering starts again. pieces are in reading order.
export type CutQuestion = {
  chapter: number
  number: number
  page: number // page of its number, counted from 1
  pieces: (Box & { page: number })[]
  printed: string // the answer as printed in the key, '' if not found
}

const isNumber = (word: Word) => /^\d{1,3}\s*\.$/.test(word.text)

// pdf.js may split "12." into "12" and ".". This joins words that touch.
function joinTouching(words: Word[]) {
  const joined: Word[] = []
  for (const word of words.toSorted((a, b) => a.x - b.x)) {
    const left = joined.find(
      (other) => Math.abs(other.y - word.y) < 6 && Math.abs(word.x - (other.x + other.width)) < 3,
    )
    if (left) {
      left.text += word.text
      left.width = word.x + word.width - left.x
    } else joined.push({ ...word })
  }
  return joined.map((word) => ({ ...word, text: word.text.trim() }))
}

// Reads one answer key page: question number -> answer as printed.
function readKey(words: Word[]) {
  const rows: { number: number; x: number; y: number; cell: Word[] }[] = []
  const others: Word[] = []
  for (const word of words) {
    const match = word.text.match(/^(\d{1,3})\s*\.(?!\d)\s*(.*)$/) // "11." or "11.d", but not "0.20"
    if (!match) others.push(word)
    else {
      const cell = match[2] ? [{ ...word, text: match[2] }] : []
      rows.push({ number: +match[1], x: word.x, y: word.y, cell })
    }
  }
  for (const word of others) {
    // A number without its dot: straight below the number before it.
    const above = rows.find((row) => row.number === +word.text - 1 && Math.abs(row.x - word.x) < 8)
    if (above && word.y > above.y && word.y - above.y < 60 && !rows.some((row) => row.number === +word.text)) {
      rows.push({ number: +word.text, x: word.x, y: word.y, cell: [] })
      continue
    }
    // Anything else belongs to the closest row, if its number is just left of it.
    const near = rows
      .filter((row) => word.x - row.x > 8 && word.x - row.x < 190 && Math.abs(word.y - row.y) < 30)
      .sort((a, b) => Math.abs(word.y - a.y) - Math.abs(word.y - b.y))
    near[0]?.cell.push(word)
  }
  return new Map(rows.map((row) => [row.number, cellText(row.cell)]))
}

// Joins a cell's words line by line. A word far to the right of the rest is a link or advert, not a note.
function cellText(cell: Word[]) {
  const words = cell.toSorted((a, b) => (Math.abs(a.y - b.y) > 12 ? a.y - b.y : a.x - b.x))
  const kept = words.filter((word, i) => {
    const before = words[i - 1]
    return !before || Math.abs(before.y - word.y) > 12 || word.x - (before.x + before.width) < 20
  })
  return kept.map((word) => word.text).join(' ')
}

// An answer key page: says "answer key" and isn't an index or a question page. words: body only, joined.
export function isKeyPage(words: Word[]) {
  const allText = words.map((word) => word.text).join(' ').toUpperCase()
  return /ANSWER\s*KEY/.test(allText) && !/INDEX|CHAPTERS|QUESTION/.test(allText)
}

// Reads a separate answer key PDF: question id ("chapter-number") -> answer as printed.
// A key page whose smallest number is 1 starts the next chapter's key; other pages continue it.
export function readKeyFile(pages: PagePositions[]) {
  const answers = new Map<string, string>()
  let section = 0
  for (const page of pages) {
    const words = joinTouching(page.words.filter((box) => box.y > 60 && box.y < page.height * 0.965))
    if (!isKeyPage(words)) continue
    const key = readKey(words)
    if (key.size === 0) continue
    if (section === 0 || Math.min(...key.keys()) === 1) section++
    for (const [number, printed] of key) answers.set(`${section}-${number}`, printed)
  }
  return answers
}

export function cutQuestions(pages: PagePositions[]) {
  const questions: CutQuestion[] = []
  let chapter = 0
  let lastSpot = '' // page, section and column of the piece added last
  let chapterEnded = true // a key ends the chapter; the next number starts a new one

  for (const [i, page] of pages.entries()) {
    const inBody = (box: Box) => box.y > 60 && box.y < page.height * 0.965 // leaves out header and footer
    const words = joinTouching(page.words.filter(inBody))
    const allText = words.map((word) => word.text).join(' ').toUpperCase()

    if (/FILL\s+YOUR/.test(allText)) continue // empty table for the student
    if (isKeyPage(words)) {
      const key = readKey(words)
      for (const question of questions) {
        if (question.chapter === chapter) question.printed ||= key.get(question.number) ?? ''
      }
      chapterEnded = true
      continue
    }

    const numbers = words.filter(isNumber)
    if (chapterEnded && numbers.length === 0) continue // cover, index
    const isQrCode = (box: Box) => box.width < 130 && Math.abs(box.width - box.height) < 1.5
    const images = page.images.filter((box) => inBody(box) && !isQrCode(box))

    // A centred heading starts both columns again, unless a picture runs past it.
    const breaks = words
      .filter((word) => !isNumber(word) && word.x < 498 && word.x + word.width > 502)
      .filter((word) => !images.some((box) => box.y < word.y + 2 && box.y + box.height > word.y + 18))
      .map((word) => word.y)

    const items = [
      // A picture often starts a little above its number, so it's sorted by a point further down.
      ...images.map((box) => ({ box, number: 0, sortY: box.y + Math.min(50, box.height / 2) })),
      ...numbers.map((box) => ({ box, number: parseInt(box.text), sortY: box.y })),
    ].map((item) => ({
      ...item,
      section: breaks.filter((y) => y <= item.box.y + 12).length,
      column: item.box.x + item.box.width / 2 < 490 ? 0 : 1,
    }))
    items.sort((a, b) => a.section - b.section || a.column - b.column || a.sortY - b.sortY)

    for (const { box, number, section, column } of items) {
      if (number) {
        if (chapterEnded || number === 1) chapter++
        chapterEnded = false
        questions.push({ chapter, number, page: i + 1, pieces: [], printed: '' })
        lastSpot = ''
        continue
      }
      if (chapterEnded) continue
      const pieces = questions.at(-1)!.pieces
      const spot = `${i} ${section} ${column}`
      if (spot === lastSpot) pieces.push(join(pieces.pop()!, box)) // two pictures in one column: one piece
      else pieces.push({ x: box.x, y: box.y, width: box.width, height: box.height, page: i + 1 })
      lastSpot = spot
    }
  }
  return questions
}

// Chapter names from the header (above y 60) of each chapter's first page: the text before the first dash,
// such as "Kinematics – JEE Main 2019". All or nothing: [] unless every chapter gets a distinct name.
// Index = chapter - 1. One chapter gives [].
export function chapterNames(pages: PagePositions[], cuts: CutQuestion[]) {
  const firstPages: number[] = []
  for (const cut of cuts) firstPages[cut.chapter - 1] ??= cut.page
  if (firstPages.length < 2) return []
  const names = firstPages.map((page) => {
    const header = joinTouching(pages[page - 1].words.filter((word) => word.y < 60))
      .toSorted((a, b) => (Math.abs(a.y - b.y) > 6 ? a.y - b.y : a.x - b.x))
      .map((word) => word.text)
      .join(' ')
    return /[-–—]/.test(header) ? header.split(/[-–—]/)[0].trim() : ''
  })
  return names.every((name) => name) && new Set(names).size === names.length ? names : []
}

function join(a: Box & { page: number }, b: Box) {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  const right = Math.max(a.x + a.width, b.x + b.width)
  const bottom = Math.max(a.y + a.height, b.y + b.height)
  return { page: a.page, x, y, width: right - x, height: bottom - y }
}

// Splits "3 (Exact answer should be 2469.3)" into the answer and the note.
// answer is '' if the key gives no usable value, such as "Dropped".
export function splitAnswer(printed: string) {
  const match = printed.match(/^([a-d]|-?\d+(?:\.\d+)?)(?![\w.])\s*(.*)$/i)
  return match ? { answer: match[1], note: match[2] } : { answer: '', note: printed }
}

// Everything about the questions except their pictures. The answer key settles the type where it can;
// until the AI has answered, the others count as options.
export function describeQuestions(cuts: CutQuestion[]): Question[] {
  const answers = cuts.map((cut) => splitAnswer(cut.printed))
  const isLetter = (answer: string) => /[a-d]/i.test(answer)
  const letter = answers.find(({ answer }) => isLetter(answer))?.answer // undefined: the key uses 1 to 4

  return cuts.map(({ chapter, number, pieces }, i) => {
    const { answer, note } = answers[i]
    let optionLabels = ['1', '2', '3', '4']
    if (letter) optionLabels = (isLetter(answer) ? answer : letter) < 'a' ? ['A', 'B', 'C', 'D'] : ['a', 'b', 'c', 'd']
    const isOption = answer === '' || optionLabels.includes(answer)
    return {
      id: `${chapter}-${number}`,
      chapter,
      number,
      picture: null,
      pieces: pieces.length,
      type: isOption ? 'options' : 'number',
      typeIsSure: answer !== '' && (!isOption || letter !== undefined),
      labels: isOption ? optionLabels : [],
      answer,
      note,
      topic: '',
      typeProbability: null,
    }
  })
}

// What the student should check, one message per line.
export function findWarnings(questions: Question[]) {
  const manyChapters = questions.some((question) => question.chapter > 1)
  const name = ({ chapter, number }: Question) =>
    manyChapters ? `chapter ${chapter}, question ${number}` : `question ${number}`
  const warnings: string[] = []

  for (const [i, question] of questions.entries()) {
    const before = questions[i - 1]
    if (before?.chapter === question.chapter) {
      if (question.number !== before.number + 1) {
        warnings.push(`Check the numbering: after ${name(before)} comes ${question.number}.`)
      }
    } else if (question.number !== 1) {
      warnings.push(`Check the numbering: the first one is ${name(question)}.`)
    }
  }

  const list = (message: string, found: Question[]) => {
    const names = manyChapters ? found.map(name).join('; ') : found.map(({ number }) => number).join(', ')
    if (found.length > 0) warnings.push(`${message}: ${names}`)
  }
  list('No picture', questions.filter(({ pieces }) => pieces === 0))
  const noAnswer = questions.filter(({ answer, note }) => !answer && !note)
  if (noAnswer.length > 0 && noAnswer.length === questions.length) {
    warnings.push("No answer key found, so the test won't be scored.")
  } else list('No answer found', noAnswer)
  list('Note in the answer key', questions.filter(({ note }) => note))
  list('Joined from several pieces, please check', questions.filter(({ pieces }) => pieces > 1))
  return warnings
}
