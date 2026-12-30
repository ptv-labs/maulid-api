# Maulid API

PTV Labs publishes five books with 92 sections and 747 entries, including headings and repeated responses. Use the offline reader, serve the generated JSON, or run the HTTP API.

| Offline reader | API book ID | Sections | Entries |
| --- | --- | ---: | ---: |
| [Maulid Diba’](reader/index.html) | maulid-diba | 29 | 153 |
| [Simthuddurar](reader/simtud/index.html) | simthuddurar | 18 | 113 |
| [Maulid Barzanji](reader/barzanji/index.html) | barzanji | 21 | 99 |
| [Qasidah Burdah](reader/burdah/index.html) | burdah | 12 | 202 |
| [Adhiya’ul Lami’](reader/adhiya/index.html) | adhiyaul-lami | 12 | 180 |

[Download v1.1.0 JSON](https://github.com/ptv-labs/maulid-api/releases/download/v1.1.0/maulid-json-v1.1.0.zip) · [Download offline reader](https://github.com/ptv-labs/maulid-api/releases/download/v1.1.0/maulid-reader-v1.1.0.zip)

Extract the reader archive and open reader/index.html. Keep the folders together for navigation.

## Quick start

Use Node.js 24.12+ (24.x) and npm. From the repository root run `npm ci` then `npm start`. In another terminal run

```sh
curl http://127.0.0.1:3000/v1/books
curl http://127.0.0.1:3000/v1/books/maulid-diba
```

| GET or HEAD | Static path under dist/ | Response |
| --- | --- | --- |
| /v1/books | v1/books.json | Array of id, title and author |
| /v1/books/{id} | v1/books/{id}.json | Metadata and ordered sections |

Use the following routes under `/v1/books/{id}`. Each has a matching static file with the same path plus `.json`.

| Suffix | Response |
| --- | --- |
| `/sections` | Ordered list with stable IDs, positions, titles, kinds and entry counts |
| `/sections/{n}` | Section with its original arrays and position |
| `/sections/{n}/entries/{m}` | One entry with scalar text fields, role, book ID and section reference |

Positions start at 1 and include headings and responses. For example, section 17 of Diba’ starts with a heading. The first sung line is entry 2. Use stable IDs from the section list to resolve positions after an edition update.

### Search and language selection

The HTTP server accepts `?lang=ar`, `?lang=latin` or `?lang=id` on book, section, entry and search requests. These select `bait`, `latin` or `idTranslation` respectively. Omit the parameter for all three. Metadata is retained. Static file hosts serve complete records and do not run search or filters.

`GET /v1/search` searches entry text in catalog order. Pass a nonempty `q` (up to 200 normalized characters). Matching ignores case, Arabic vowel marks, elongation strokes and Latin accents. Punctuation acts as a separator. Returned text preserves the original spelling. Optionally restrict by `book` and `lang`. Results include `total`, `limit` (default 20, maximum 100), `offset` (default 0) and `results`. Invalid filters return 400, unknown books return 404 and no matches return an empty results array.

```sh
curl http://127.0.0.1:3000/v1/books/maulid-diba/sections
curl 'http://127.0.0.1:3000/v1/books/maulid-diba/sections/17/entries/2?lang=ar'
curl -G http://127.0.0.1:3000/v1/search --data-urlencode 'q=يا نبي' -d 'book=maulid-diba&limit=5'
```

```js
const url = new URL("http://127.0.0.1:3000/v1/search");
url.search = new URLSearchParams({ q: "rindu", lang: "id", limit: "5" });
const response = await fetch(url);
if (!response.ok) throw new Error(String(response.status));
for (const entry of (await response.json()).results) {
  console.log(entry.sectionId, entry.number, entry.idTranslation);
}
```

Add `arabic=plain` to a GET book, section, entry, plan or search request for Arabic without vowel marks and elongation strokes. The default `arabic=original` preserves the source. Example: `/v1/books/maulid-diba/sections/17/entries/2?arabic=plain`.

Search defaults to `match=smart`. For Latin queries with at least four folded letters this also matches selected spelling variants, including doubled letters, sy/sh, q/k, and o/a. It can produce extra matches. Use `match=exact` for normalized substring matching without phonetic expansion. Try `/v1/search?q=yaa+nabii+salaam&lang=latin`.

The API also accepts .json suffixes. Unknown resources return 404 and unsupported methods 405. Run `npm run build` to regenerate dist/v1 from data/books.json. Restart the server after edits. To rebuild the standalone reader run `npm run build` followed by `python3 reader/render.py` with Python 3.10+.

## Reading plans

These GET paths are relative to `/v1/books/{id}`. Static files use the same path with a `.json` suffix. Existing full book responses retain their original shape.

| Path | Content |
| --- | --- |
| `/metadata` | Arabic title and author, region, short biography, historical context, genre, counts and availability of qiyam |
| `/readings/full` | Entire book, including opening Tawassul |
| `/readings/short` | Tawassul, first body section, qiyam and closing prayer. Burdah uses chapter III in place of qiyam |
| `/readings/mahalul-qiyam` | Standing section only. Burdah returns an empty sections array |
| `/readings/doa` | Closing prayer only |
| `/readings/without-tawassul` | All sections except the opening |
| `/quality` | Checked entry count and review flags with section ID and one-based entry number |
| `/revisions` | Selected Git commits and versioned editorial changes with before and after text |

Plans contain `bookId`, `mode` and `sections`. The original section numbers remain unchanged. For each entry, read `section.cues[i]` or the entry endpoint's `cue`. The suggested roles are leader for narrative, congregation for responses and qiyam, and heading for titles. The standing flag follows the section type. These are PTV editorial defaults. Local practice may differ. The short plan is a selection, not a separate historical edition.

`repeat` counts the entire line, including its first reading. Headings have zero. The default for a reading is one. When `repeatPhrase` is present, only its text takes the stated total count. Read the surrounding text once. A non-Arabic language filter omits the Arabic phrase cue.

### Personal Tawassul

POST JSON to `/v1/books/{id}/readings/custom` to replace the opening for one response. The server does not write it to disk. Avoid sending private names to an untrusted host. For local-only composition use the [SDK](sdk/README.md) or offline reader. User input is plain text. Do not insert it as HTML.

```sh
curl http://127.0.0.1:3000/v1/books/maulid-diba/readings/custom \
  -H 'Content-Type: application/json' \
  -d '{"mode":"short","tawassul":[{"arabic":"بِسْمِ اللهِ","latin":"Bismillāh","translation":"Dengan nama Allah."}]}'
```

Use `full` (default) or `short`. Supply 1–50 entries with Arabic and Indonesian text. Latin is optional. Each field accepts at most 4,000 UTF-16 code units. The HTTP body limit is 64 KiB. Invalid input, oversized bodies and unsupported media types return 400, 413 and 415 respectively. The replacement retains position 1 and uses ID `custom-tawassul`.

### Text quality and editorial history

Run `npm run audit:text` to check the catalog and print warnings. Missing required lines, invalid characters, detached marks outside known editorial cases and misaligned arrays fail the build. Possible doubled words, word boundaries, unusual vowel combinations, detached marks and missing Latin text are review flags. An automated flag is not a ruling on the correct reading. A null Latin heading is preserved. Arabic text remains unchanged in 1.1.0. Profiles in `data/profiles.json` are short editorial introductions, with Arabic names based on the opening headings and Tawassul. Add a revision record when editing a text. The first recorded public edition is linked by commit and the detailed wording log begins in 1.1.0.

## Reading the data

Use each section's stable id. For a given index i, bait[i] holds Arabic, latin[i] holds transliteration, idTranslation[i] holds Indonesian for each entry and role[i] distinguishes heading, reading and response. A missing transliteration is null. Keep its position. Render Arabic with lang="ar" and dir="rtl". The pages field records a digital reading locator.

Each book opens with Tawassul. In Diba’, section 17 is an inserted mahalul qiyam and 29 is the closing prayer. Editorial approval is by PTV. No independent scholarly certification is claimed. Two detached kasrah marks were repositioned in sections 16 and 29. The low noon before alif in section 6 is preserved.

## Rights

MIT covers code only. PTV reports permission to publish these five editions. This package grants no additional licence to republish the text, transliteration or translation. Check permissions before redistributing content.

## Development

Run `npm run lint`, `npm test` and `npm run build`. For unpublished editions provide preview/books.json with reviewed=false and run `npm run preview` on port 3001. Separate preview books stay outside the release build.

## Bahasa Indonesia

Nomor bacaan dan entri dimulai dari 1, termasuk judul dan jawaban jemaah. Gunakan `/v1/search?q=rindu&lang=id` untuk mencari terjemahan, atau `lang=ar` untuk mencari teks Arab tanpa harakat. Pencarian memerlukan server HTTP.

Buka menu **Atur bacaan & tawassul** untuk memilih susunan, melihat panduan, menampilkan Arab tanpa harakat, atau mengubah tawassul sementara. Buka reader/index.html untuk membaca tanpa internet. Pilih bacaan melalui daftar di atas. Tombol Latin mengatur transliterasi. Tombol Arti menampilkan terjemahan Indonesia. A− dan A+ mengatur ukuran huruf Arab. Lisensi MIT hanya berlaku untuk kode.

Penyunting edisi PTV Labs · Muhammad Zidnal Falah
