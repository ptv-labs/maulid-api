# Maulid API

PTV Labs publishes five books with 92 sections and 747 entries, including headings and repeated responses. Use the offline reader, serve the generated JSON, or run the HTTP API. Muhammad Zidnal Falah has reviewed the Indonesian translations of all five books.

Edition editor · Muhammad Zidnal Falah

| Offline reader | API book ID | Sections | Entries |
| --- | --- | ---: | ---: |
| [Maulid Diba’](reader/index.html) | maulid-diba | 29 | 153 |
| [Simthuddurar](reader/simtud/index.html) | simthuddurar | 18 | 113 |
| [Maulid Barzanji](reader/barzanji/index.html) | barzanji | 21 | 99 |
| [Qasidah Burdah](reader/burdah/index.html) | burdah | 12 | 202 |
| [Adhiya’ul Lami’](reader/adhiya/index.html) | adhiyaul-lami | 12 | 180 |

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

The API also accepts .json suffixes. Unknown resources return 404 and unsupported methods 405. Run `npm run build` to regenerate dist/v1 from data/books.json. Restart the server after edits. To rebuild the standalone reader use `python3 reader/render.py` with Python 3.10+.

## Reading the data

Use each section's stable id. For a given index i, bait[i] holds Arabic, latin[i] holds transliteration, idTranslation[i] holds Indonesian for each entry and role[i] distinguishes heading, reading and response. A missing transliteration is null. Keep its position. Render Arabic with lang="ar" and dir="rtl". The pages field records a digital reading locator.

Each book opens with Tawassul. In Diba’, section 17 is an inserted mahalul qiyam and 29 is the closing prayer. Editorial approval is by PTV. No independent scholarly certification is claimed. Two detached kasrah marks were repositioned in sections 16 and 29. The low noon before alif in section 6 is preserved.

## Rights

MIT covers code only. PTV reports permission to publish these five editions. This package grants no additional licence to republish the text, transliteration or translation. Check permissions before redistributing content.

## Development

Run `npm run lint`, `npm test` and `npm run build`. For unpublished editions provide preview/books.json with reviewed=false and run `npm run preview` on port 3001. Separate preview books stay outside the release build. See source.translationStatus for the translation review status.

## Bahasa Indonesia

Buka reader/index.html untuk membaca tanpa internet. Pilih bacaan melalui daftar di atas. Tombol Latin mengatur transliterasi. Tombol Arti menampilkan terjemahan Indonesia. Seluruh terjemahan sudah ditashih oleh Muhammad Zidnal Falah. A− dan A+ mengatur ukuran huruf Arab. Lisensi MIT hanya berlaku untuk kode.
