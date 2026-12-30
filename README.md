# Maulid API

Local TypeScript prototype. No published edition yet. Code is MIT. Each edition requires separate redistribution clearance.

Use Node 24.12+ (24.x) and npm. Run `npm ci`, then `npm start`. In a second terminal run `curl http://127.0.0.1:3000/v1/books`. The initial response is `[]`.

|GET or HEAD|Static file under dist/|JSON response|
|---|---|---|
|/v1/books|v1/books.json|Array of id, title and author|
|/v1/books/{id}|v1/books/{id}.json|Full edition with source and ordered sections|

The local server also accepts the .json paths. Unknown resources return 404 and unsupported methods 405. Restart after changes. Run `npm run build` to regenerate dist/v1 from data/books.json. A static host only needs those files. No database required.

See [schema](schema.json) and [synthetic tests](test/api.ts). Each section has ordered Arabic bait strings. Use a separate edition ID for variants. Validation checks structure and unique IDs. Reviewers must verify wording and rights manually.

## Bahasa Indonesia

Jalankan `npm ci` lalu `npm start`. Katalog masih kosong sampai teks dan izin edisi pertama terverifikasi. Lisensi MIT hanya untuk kode.
