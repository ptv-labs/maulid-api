import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	createClient,
	ApiError,
	composeReading,
	plainArabic,
	modes,
	type Book,
} from "../sdk/src/index.ts";
import { generate } from "../src/build.ts";
import { audit } from "../src/catalog.ts";
import { api } from "../src/server.ts";
const books: Book[] = JSON.parse(readFileSync("data/books.json", "utf8"));
const files = generate(books);
const custom = [{ arabic: "بِسْمِ اللهِ", translation: "Dengan nama Allah." }];
test("all plans use original positions, preserve content and expose cues", () => {
	for (const b of books) {
		const root = `/v1/books/${b.id}`;
		const read = (path: string) =>
			JSON.parse(files.get(`${root}/${path}.json`) ?? "null");
		const metadata = read("metadata");
		assert.match(metadata.titleArabic, /[ء-ي]/u);
		assert.ok(metadata.history && metadata.biography && metadata.authorArabic);
		assert.equal(metadata.entryCount, read("quality").entries);
		for (const m of modes) {
			const sections = composeReading(b, m);
			assert.deepEqual(read(`readings/${m}`).sections, sections);
			for (const s of sections) {
				assert.deepEqual(s.bait, b.sections[s.number - 1].bait);
				assert.equal(s.cues.length, s.bait.length);
				for (const [i, cue] of s.cues.entries()) {
					assert.equal(cue.standing, s.kind === "mahalul-qiyam");
					if (s.role?.[i] === "response")
						assert.equal(cue.recitation, "congregation");
				}
			}
		}
		assert.equal(
			composeReading(b, "mahalul-qiyam").length,
			b.id === "burdah" ? 0 : 1,
		);
		assert.equal(composeReading(b, "doa").length, 1);
		assert.equal(
			composeReading(b, "without-tawassul").length,
			b.sections.length - 1,
		);
		assert.deepEqual(
			composeReading(b, "short").map((s) => s.number),
			[
				1,
				2,
				b.id === "burdah"
					? 4
					: b.sections.findIndex((s) => s.kind === "mahalul-qiyam") + 1,
				b.sections.length,
			],
		);
		for (const rev of read("revisions"))
			for (const change of rev.changes ?? []) {
				const s = b.sections.find((x) => x.id === change.sectionId);
				assert.equal(s?.idTranslation?.[change.entry - 1], change.after);
				assert.notEqual(change.before, change.after);
			}
	}
});
test("whole verses and phrases are distinct", () => {
	const d = composeReading(books[0])[15].cues[0];
	assert.equal(d.repeat, 1);
	assert.equal(d.repeatPhrase?.count, 3);
	assert.ok(d.repeatPhrase?.text.startsWith("سُبْ"));
	const a = composeReading(books[4]);
	assert.equal(a[6].cues[12].repeatPhrase?.count, 4);
	assert.equal(a[7].cues[1].repeat, 3);
});
test("normalization and custom tawassul do not mutate source readings", () => {
	assert.equal(plainArabic("إِلَى اللّٰـهِ"), "إلى الله");
	const before = JSON.stringify(books[0]);
	const plan = composeReading(books[0], "short", custom);
	assert.equal(plan[0].latin?.[0], null);
	plan[1].bait[0] = "";
	assert.equal(JSON.stringify(books[0]), before);
	assert.throws(() => composeReading(books[0], "doa", custom));
	assert.throws(() => composeReading(books[0], "full", []));
});
test("text audit catches blank fields, repeated words, vowel conflicts and broken Unicode", () => {
	const b = structuredClone(books[0]);
	const s = b.sections[0];
	if (!s.idTranslation) throw Error();
	s.idTranslation[0] = " ";
	assert.throws(() => audit(b));
	s.idTranslation[0] = "bad�";
	assert.throws(() => audit(b));
	s.idTranslation[0] = "dan dan";
	s.bait[0] = "سَُ";
	const issues = audit(b).warnings.map((w) => w.issue);
	assert.ok(
		issues.includes("repeated-word") && issues.includes("check-vowel-marks"),
	);
});
test("SDK uses live API for readings, filters, custom POST, validation and search", async (t) => {
	const server = api(files).listen(0, "127.0.0.1");
	t.after(() => {
		server.close();
	});
	await once(server, "listening");
	const addr = server.address();
	assert(addr && typeof addr === "object");
	const base = `http://127.0.0.1:${addr.port}/v1`,
		client = createClient(base),
		id = books[0].id;
	assert.equal((await client.listBooks()).length, 5);
	assert.equal((await client.getMetadata(id)).entryCount, 153);
	assert.equal((await client.getQuality(id)).entries, 153);
	assert.ok((await client.getRevisions(id)).length);
	assert.equal((await client.listSections(id)).length, 29);
	assert.equal((await client.getSection(id, 17)).kind, "mahalul-qiyam");
	const original = await client.getBook(id);
	const changed = await client.customReading(id, custom, "short");
	assert.deepEqual(changed.sections, composeReading(original, "short", custom));
	assert.deepEqual(await client.getBook(id), original);
	await assert.rejects(
		client.customReading(id, [{ arabic: "no", translation: "text" }]),
		(e) => e instanceof ApiError && e.status === 400,
	);
	const path = `${base}/books/${id}/readings/custom`;
	assert.equal((await fetch(path, { method: "OPTIONS" })).status, 204);
	assert.equal((await fetch(path, { method: "POST", body: "x" })).status, 415);
	assert.equal(
		(
			await fetch(path, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: "x".repeat(65537),
			})
		).status,
		413,
	);
	const entry = await client.getEntry(id, 17, 2, {
		arabic: "plain",
		lang: "ar",
	});
	assert.equal(entry.bait, plainArabic(original.sections[16].bait[1]));
	assert.equal(entry.cue.standing, true);
	const q = await client.getReading(id, "mahalul-qiyam", "plain");
	assert.equal(q.sections[0].bait[1], entry.bait);
	assert.equal(
		(await client.getReading("burdah", "mahalul-qiyam")).sections.length,
		0,
	);
	const opts = { book: id, lang: "latin" } as const;
	const hits = await client.search("yaa nabii salaam", opts);
	assert.ok(hits.results.some((r) => r.sectionNumber === 17 && r.number === 2));
	assert.equal(
		(await client.search("yaa nabii salaam", { ...opts, match: "exact" }))
			.total,
		0,
	);
	assert.equal((await fetch(`${base}/search?q=abc&match=unknown`)).status, 400);
	assert.equal((await fetch(`${base}/books/burdah?arabic=bad`)).status, 400);
});
