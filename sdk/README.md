# @ptv-labs/maulid

A dependency-free ESM client for the PTV Labs Maulid API. Supports modern browsers and Node.js with native fetch and structuredClone. TypeScript definitions are included.

Install the GitHub release asset with npm.

```sh
npm install https://github.com/ptv-labs/maulid-api/releases/download/v1.1.0/ptv-labs-maulid-1.1.0.tgz
```

Start the API separately with `npm ci && npm start` in the repository root. The default client uses http://127.0.0.1:3000/v1 and does not include any texts.

```ts
import { getBook, createClient, composeReading, plainArabic } from '@ptv-labs/maulid'

const diba = await getBook('maulid-diba')
const api = createClient('http://127.0.0.1:3000/v1')
const book = await api.getMetadata(diba.id)
const hits = await api.search('yaa nabii salaam', { book: diba.id, lang: 'latin' })
const plan = await api.getReading(diba.id, 'mahalul-qiyam', 'plain')
console.log(book.titleArabic, hits.total, plan.sections[0]?.cues[1])

// Compose locally. The replacement is never sent over the network.
const custom = [{ arabic: 'بِسْمِ اللهِ', translation: 'Dengan nama Allah.' }]
const local = composeReading(diba, 'short', custom)
console.log(plainArabic(local[0].bait[0]))
```

Use `listBooks()`, `getBook(id)`, `listSections(id)`, `getSection(id, n)`, `getEntry(id, n, m)`, `getMetadata(id)`, `getQuality(id)` and `getRevisions(id)` for records. Positions start at 1. Use `customReading(id, custom, 'short')` only when you intend to send the replacement to the configured server. HTTP failures throw `ApiError` with a numeric `status`. The optional second argument to `createClient` is a fetch implementation.

The SDK is MIT licensed. Content rights are separate. See the [API reference](https://github.com/ptv-labs/maulid-api#reading-plans) for options.
