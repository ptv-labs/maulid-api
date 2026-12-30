# Maulid API · 0.1.0

Read the PTV edition of Maulid Diba’ offline in [reader/index.html](reader/index.html), host the generated JSON, or run the local HTTP API. The catalog contains 29 sections and 153 entries, including headings and repeated responses.

## Quick start

Use Node.js 24.12+ (24.x) and npm. From the repository root run `npm ci` then `npm start`. In another terminal run

```sh
curl http://127.0.0.1:3000/v1/books
curl http://127.0.0.1:3000/v1/books/maulid-diba
```

| GET or HEAD | Static path under dist/ | Response |
| --- | --- | --- |
| /v1/books | v1/books.json | Array of id, title and author |
| /v1/books/maulid-diba | v1/books/maulid-diba.json | Metadata and ordered sections |

The API also accepts .json suffixes. Unknown resources return 404 and unsupported methods 405. Run `npm run build` to regenerate dist/v1 from data/books.json. Restart the server after edits. To rebuild the standalone reader use `python3 reader/render.py` with Python 3.10+.

## Reading the data

Use each section's stable id. For a given index i, bait[i] holds Arabic, latin[i] holds transliteration, idTranslation[i] holds Indonesian for Tawassul only and role[i] distinguishes heading, reading and response. A missing transliteration is null. Keep its position. Render Arabic with lang="ar" and dir="rtl". The pages field records a digital reading locator.

The first section is PTV's six-part Tawassul. Section 17 is an inserted mahalul qiyam and 29 is the closing prayer. Editorial approval is by PTV. No independent scholarly certification is claimed. Two detached kasrah marks were repositioned in sections 16 and 29. The low noon before alif in section 6 is preserved.

## Rights

MIT covers code only. PTV supplied Tawassul and reports permission for sections 2–29. See source.credits for contributors. This package grants no additional licence to republish the text, transliteration or translation. Check permissions before redistributing content.

## Development

Run `npm run lint`, `npm test` and `npm run build`. For unpublished editions provide preview/books.json with reviewed=false and run `npm run preview` on port 3001. Drafts stay outside the release build.

## Bahasa Indonesia

Buka reader/index.html untuk membaca tanpa internet. Pilih bacaan melalui daftar di atas. Tombol Latin mengatur transliterasi. Terjemahan hanya tersedia untuk tawassul. A− dan A+ mengatur ukuran huruf Arab. Lisensi MIT hanya berlaku untuk kode.
