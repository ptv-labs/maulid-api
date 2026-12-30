# Maulid API

PTV Labs publishes five books with 92 sections and 747 entries, including headings and repeated responses. Use the offline reader, serve the generated JSON, or run the HTTP API.

| Offline reader | API book ID | Sections | Entries |
| --- | --- | ---: | ---: |
| [Maulid Diba’](reader/index.html) | maulid-diba | 29 | 153 |
| [Simthuddurar](reader/simtud/index.html) | simthuddurar | 18 | 113 |
| [Maulid Barzanji](reader/barzanji/index.html) | barzanji | 21 | 99 |
| [Qasidah Burdah](reader/burdah/index.html) | burdah | 12 | 202 |
| [Adhiya’ul Lami’](reader/adhiya/index.html) | adhiyaul-lami | 12 | 180 |

[Download v1.0.0 JSON](https://github.com/ptv-labs/maulid-api/releases/download/v1.0.0/maulid-json-v1.0.0.zip) · [Download offline reader](https://github.com/ptv-labs/maulid-api/releases/download/v1.0.0/maulid-reader-v1.0.0.zip)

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

The API also accepts .json suffixes. Unknown resources return 404 and unsupported methods 405. Run `npm run build` to regenerate dist/v1 from data/books.json. Restart the server after edits. To rebuild the standalone reader use `python3 reader/render.py` with Python 3.10+.

## Reading the data

Use each section's stable id. For a given index i, bait[i] holds Arabic, latin[i] holds transliteration, idTranslation[i] holds Indonesian for each entry and role[i] distinguishes heading, reading and response. A missing transliteration is null. Keep its position. Render Arabic with lang="ar" and dir="rtl". The pages field records a digital reading locator.

Each book opens with Tawassul. In Diba’, section 17 is an inserted mahalul qiyam and 29 is the closing prayer. Editorial approval is by PTV. No independent scholarly certification is claimed. Two detached kasrah marks were repositioned in sections 16 and 29. The low noon before alif in section 6 is preserved.

## Rights

MIT covers code only. PTV reports permission to publish these five editions. This package grants no additional licence to republish the text, transliteration or translation. Check permissions before redistributing content.

## Development

Run `npm run lint`, `npm test` and `npm run build`. For unpublished editions provide preview/books.json with reviewed=false and run `npm run preview` on port 3001. Separate preview books stay outside the release build.

## Bahasa Indonesia

Nomor bacaan dan entri dimulai dari 1, termasuk judul dan jawaban jemaah. Gunakan `/v1/search?q=rindu&lang=id` untuk mencari terjemahan, atau `lang=ar` untuk mencari teks Arab tanpa harakat. Pencarian memerlukan server HTTP.

Buka reader/index.html untuk membaca tanpa internet. Pilih bacaan melalui daftar di atas. Tombol Latin mengatur transliterasi. Tombol Arti menampilkan terjemahan Indonesia. A− dan A+ mengatur ukuran huruf Arab. Lisensi MIT hanya berlaku untuk kode.

Penyunting edisi PTV Labs · Muhammad Zidnal Falah
