import { clearQuestions, extractState } from '../extract/extract.svelte'
import { clearPages } from '../pdf/pdf.svelte'
import { fromJson, type Attempt } from './json'

// fromFile: the questions came from a saved test, not a PDF (no automatic AI run). attempt: the file's last test.
// savedReport: the report shows that saved attempt ("See last report"), so there is nothing new to save.
export const openState = $state({ fromFile: false, attempt: null as Attempt | null, savedReport: false })

// Replaces the current paper with the one in this file. Makes no AI call.
// A bad file leaves the current paper as it is. Throws "This isn't a PDF to Test file..." if the file can't be read.
export async function openJson(file: File) {
  const paper = await fromJson(await file.text()) // throws before anything is cleared
  clearQuestions()
  clearPages()
  extractState.name = paper.name
  extractState.chapterNames = paper.chapterNames
  extractState.questions = paper.questions
  extractState.total = paper.questions.length
  Object.assign(openState, { fromFile: true, attempt: paper.attempt, savedReport: false })
}
