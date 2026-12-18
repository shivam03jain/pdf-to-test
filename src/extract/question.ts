import type { PageImage } from '../pdf/pdf.svelte'

export type Question = {
  id: string // chapter and number, such as "3-12"
  chapter: number // 1, 2, 3...: goes up when the numbering restarts
  number: number // as printed
  picture: PageImage | null // null if none was found
  pieces: number // 2 or more: joined from several places, worth checking
  type: 'options' | 'number'
  typeIsSure: boolean // true if the answer key settles the type
  labels: string[] // button labels, such as a to d; [] for number answers
  answer: string // '' if the key has no usable answer: not scored
  note: string // remark printed in the key, '' if none
  topic: string // '' in #3; filled in #7
  typeProbability: number | null // Decision 2's probability for `type`; null if the key settled it or the AI hasn't answered
}
