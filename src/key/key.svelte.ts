const STORAGE_NAME = 'pdf-to-test-gemini-key'

// Shared by every component that imports it. Change keyState.value; never replace keyState itself.
export const keyState = $state({ value: localStorage.getItem(STORAGE_NAME) ?? '' })

export function setKey(key: string, remember: boolean) {
  keyState.value = key
  if (remember) localStorage.setItem(STORAGE_NAME, key)
}

export function forgetKey() {
  keyState.value = ''
  localStorage.removeItem(STORAGE_NAME)
}
