# Bring your own key, with setup guide (#1)

> Status: built and verified 2026-12-17, and the user reported that a real key works.

## Summary
The student pastes their own Gemini key. The app checks it with Google and remembers it on the device, unless they untick "Remember".

```mermaid
flowchart LR
    G[Setup guide] -.-> I[Paste key]
    I --> C{checkKey<br/>GET /v1beta/models}
    C -->|error| E[Show message] --> I
    C -->|200| M[keyState.value<br/>in memory]
    M -->|"Remember" ticked,<br/>the default| L[(localStorage)]
    L -.->|page load| M
    M --> U[Upload unlocked, #2]
    M --> F[Forget key] -->|clears both| I
```

## Scope

| Area | In | Out |
|---|---|---|
| UI | Key box, Save button, message, "Remember" checkbox (ticked by default), "Forget key", collapsible guide | Styling beyond basic CSS, screenshots in the guide |
| UX | Clear message per failure; button disabled while checking | Re-checking a remembered key on page load |
| Frontend logic | Key state, key check, storage on by default | Upload (#2), page extraction calls (#3), retries |
| Server | none | |
| Database | none (`localStorage` only, can be unticked) | Encrypting the saved key |

**What this exposes for later features**

| Feature | Uses |
|---|---|
| #2 Upload | Shows itself only when `keyState.value` is not empty |
| #3 Extraction | Adds its call to `src/ai.ts`, sending `keyState.value` |
| #12 Retake | Must not look at `keyState`. `App.svelte` must never hide the whole page behind the key |

## What Google's docs and tests say (checked 2026-12-17)

| Question | Finding | Source |
|---|---|---|
| Key-check endpoint | `GET https://generativelanguage.googleapis.com/v1beta/models?pageSize=1`. Lists models, generates nothing | [list models](https://aistudio.google.com/api-reference/models/list-models) |
| Uses quota? | Docs call it a read-only metadata endpoint. No page found states its quota cost | [troubleshooting](https://aistudio.google.com/docs/troubleshooting#api-key-leaked-or-blocked) |
| **Limit of this check** | A 200 proves only that the key exists, **not** that the project may generate (free tier unavailable, phone verification needed) | same page |
| How the key is sent | `x-goog-api-key` header; `?key=` also works, but puts the key in the URL | [API keys](https://aistudio.google.com/docs/api-key), [list models](https://aistudio.google.com/api-reference/models/list-models) |
| Callable from a browser? | **Yes.** Headless Chrome on `http://localhost` could read the replies; `https://example.github.io` is allowed too (curl) | own test, fake keys |
| Restrict by website? | **Not for new keys.** AI Studio has made only "auth" keys since 2026-05-28, and IP addresses are "the only restriction available for authorization keys" | [API keys](https://aistudio.google.com/docs/api-key), [Cloud keys](https://docs.cloud.google.com/docs/authentication/api-keys#adding-application-restrictions) |
| Default protection | Auth keys work only with the Gemini API, and leaked ones are blocked quickly | [API keys](https://aistudio.google.com/docs/api-key) |
| Older "standard" keys | Still work if restricted, and can be limited to websites. Localhost would then need its own entry (inferred; docs don't mention it) | both pages above |
| Free key | Accept the terms in AI Studio: new users get a default project and key. Some projects need phone verification | [API keys](https://aistudio.google.com/docs/api-key), [verification](https://aistudio.google.com/docs/verification) |
| Available in India? | Yes, India is listed | [available regions](https://aistudio.google.com/docs/available-regions) |
| Training | On the free tier Google uses inputs and outputs to improve products, and human reviewers may read them | [terms](https://aistudio.google.com/docs/terms#data-use-unpaid) |

**Errors**

| Case | Reply | Seen or documented |
|---|---|---|
| Wrong key | 400 `API_KEY_INVALID` | seen |
| Wrong key starting with `AQ.` | 401 `UNAUTHENTICATED` | seen |
| New key not active yet (up to 1 minute) | 401 `UNAUTHENTICATED` | [documented](https://aistudio.google.com/docs/api-key) |
| Leaked or blocked key | 403 `PERMISSION_DENIED` | [documented](https://aistudio.google.com/docs/troubleshooting#api-key-leaked-or-blocked) |
| Standard key used from a disallowed website | `API_KEY_HTTP_REFERRER_BLOCKED` | [documented](https://github.com/googleapis/googleapis/blob/master/google/api/error_reason.proto) |
| Offline, or odd characters in the key (such as `…`) | `fetch` throws `TypeError` | odd characters seen |

**Not confirmed (no real key used):** the 200 reply, the 403 replies, and the current AI Studio button labels.

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Key check | List models | No generation; tiny request | Doesn't prove generation works, so #3 must show Google's error message |
| Sending the key | Header | Key stays out of URLs | None found |
| Shared state | One exported `$state` object in a `.svelte.ts` file | Any component can read it; no library | Change `keyState.value`, never replace `keyState` ([Svelte docs](https://svelte.dev/docs/svelte/$state#Passing-state-across-modules)) |
| Remembering | `localStorage`, **on by default** | Key survives a reload; no pasting each visit | Unless unticked, the key sits in plain text on the device; other sites on the same `<user>.github.io` address can read it, as can anyone using that browser profile |
| Remembered key on load | Trust it, no check | No request on load | A dead key shows up only on first use |
| Guide | `<details>` element | Opens and closes without code | Basic look |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | **Key box, memory only.** Export `keyState = $state({ value: '' })`. `KeySetup` has a password-type input in a form; saving stores the trimmed key and swaps the form for "Key set". Show `KeySetup` in `App` | `src/key/key.svelte.ts`, `src/key/KeySetup.svelte`, `src/App.svelte` | Saving any text shows "Key set"; a reload shows the form again (until step 3); `npm run check` passes | done |
| 2 | **Check the key.** `checkKey(key)` calls the list-models endpoint and throws an `Error` with a readable message if it fails. `KeySetup` stores the key only if it passes | `src/ai.ts`, `src/key/KeySetup.svelte` | A fake key shows the "not valid" message and isn't stored; offline shows the "couldn't reach" message; a real key shows "Key set" (user tests this) | done; real key tested by the user |
| 3 | **Remember and forget.** Checkbox, ticked by default: when ticked, a key that passes is also saved to `localStorage`, and loaded at startup. "Forget key" clears memory and storage | `src/key/key.svelte.ts`, `src/key/KeySetup.svelte` | The box starts ticked. Ticked: the key survives a reload. Unticked: `localStorage` stays empty and a reload shows the form. Forget: the form is back, also after a reload. Without a real key, test loading and forgetting by setting the `localStorage` entry by hand | done; tested with a mocked Google reply |
| 4 | **Setup guide.** A collapsible guide under the form, with the text below | `src/key/KeyGuide.svelte`, `src/key/KeySetup.svelte` | The guide opens and closes, its links open in a new tab, and `npm run check` and `npm run build` pass | done |

**Messages for step 2**

| Case | Message |
|---|---|
| 400 or 401 | "This key isn't valid. If you just created it, wait a minute and try again." |
| Any other error status | Google's own `error.message` |
| `fetch` throws | "Couldn't reach Google. Check your connection and paste the key again." |

**Guide text for step 4**
1. Open [Google AI Studio](https://aistudio.google.com/apikey), sign in and accept the terms.
2. Copy the key made for you, or choose **Create API key**.
3. Paste it above. If Google asks you to verify the project, follow its link.

- **Under 18? Do this with a parent.** They should create the key with their own Google account and be with you while you use it.
- Google requires users of this API to be 18 or older.
- This tool is intended for users in India. The free tier isn't offered for apps used in the EEA, UK or Switzerland.
- Don't set up billing on this key's project. Then a leaked key can't cost you money.
- Untick "Remember" on a shared device. If the key leaks, delete it in AI Studio.
- On the free tier, Google may use your PDFs to improve its products, and people may read them. Don't upload private documents.

## Decided (2026-12-17)

| Topic | Decision | By |
|---|---|---|
| Remember the key | On by default, can be unticked | User |
| Provider and audience | Keep Gemini. Free, non-commercial, personal-use tool intended for users in India | User |
| Under-18s | The guide tells them to do this with a parent: the parent's Google account, parent present. Guidance only; it does **not** meet or lift Google's 18+ rule | User; limits from the [terms](https://aistudio.google.com/docs/terms#age-requirements) |
| Website restriction | Dropped, because new keys can't do it. "No billing" and "delete if leaked" advice instead | Coordinator's reading of "keep it as it is", not an explicit answer |

**Settle before any public launch:** the terms also cover apps *likely to be accessed by* under-18s, and say "not for consumer use". Being free and personal isn't listed as an exception.

## How it works

| File | Role |
|---|---|
| `src/ai.ts` | `checkKey(key)`: returns if Google accepts the key, otherwise throws an `Error` whose message is shown as is |
| `src/key/key.svelte.ts` | `keyState`, loaded from `localStorage` at startup; `setKey` and `forgetKey` change it |
| `src/key/KeySetup.svelte` | Form, or "Key set" with "Forget key", depending on `keyState.value` |
| `src/key/KeyGuide.svelte` | Guide text only, no logic |

`localStorage` entry name: `pdf-to-test-gemini-key`.

## Verification (2026-12-17)
Production build in headless Chrome 159, with fake keys. "Mocked" means the test faked Google's reply.

| Check | Result |
|---|---|
| `npm run check`, `npm run build` | pass, 0 errors, 0 warnings |
| Fake key and fake `AQ.` key, sent to Google | pass: "not valid" message, nothing stored |
| Offline; odd character in the key | pass: "Couldn't reach Google" message |
| Empty box | pass: no request sent |
| 403 (mocked) | pass: shows Google's message |
| Accepted key (mocked), box ticked | pass: spaces trimmed, stored, survives a reload, no request on reload |
| Accepted key (mocked), box unticked | pass: `localStorage` stays empty, form returns after a reload |
| Forget key | pass: memory and storage cleared, also after a reload |
| Guide | pass: opens, link set to open in a new tab |
| Scope, dependencies, embedded keys | pass: nothing extra, no new dependency, no key in `src` or `dist` |
| Real Gemini key | works, reported by the user |
| Real 403 replies, AI Studio button labels, other browsers, phones | not tested |

## What's left
- Nothing blocking: the user tested a real key on 2026-12-17 and reported it works.
- #2 must hide the upload until `keyState.value` is set.
- #3 must show Google's error message when generating fails.
- Optional: if Google returns an error that isn't JSON (a 503 page, say), the user sees a technical message (`src/ai.ts:20`).

## Gotchas
- "Remember" is ticked on every page load. After "Forget key" it keeps the user's last setting until a reload. This is fine: "on by default" is the starting value, and it doesn't undo an untick on a shared device.
- The browser may offer to save the key as a password. That is separate from our "Remember" checkbox.
- A key that passes can still fail at #3. That isn't a bug in this feature.
