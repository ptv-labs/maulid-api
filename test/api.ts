import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { generate } from "../src/build.ts";
import { api } from "../src/server.ts";

const section = {
	id: "one",
	kind: "fasal",
	title: "Fixture",
	pages: "1",
	bait: ["اختبار"],
};
const book = {
	id: "fixture",
	title: "Test",
	author: "Test",
	source: {
		edition: "Test",
		reference: "Test",
		rights: "Test",
		evidence: "Test",
		reviewer: "Test",
		reviewed: true,
	},
	sections: [section],
};
test("empty catalog", () =>
	assert.equal(generate([]).get("/v1/books.json"), "[]"));
test("reject invalid releases", () => {
	for (const input of [
		[book, book],
		[{ ...book, sections: [section, section] }],
		[{ ...book, source: { ...book.source, reviewed: false } }],
		[{ ...book, id: "../" }],
		[{ ...book, sections: [{ ...section, bait: ["Latin"] }] }],
		[{ ...book, source: {} }],
	])
		assert.throws(() => generate(input));
});
test("REST and static paths agree", async (t) => {
	const files = generate([book]);
	const server = api(files).listen(0, "127.0.0.1");
	t.after(() => {
		server.close();
	});
	await once(server, "listening");
	const address = server.address();
	assert(address && typeof address === "object");
	const base = `http://127.0.0.1:${address.port}`;
	for (const [path, body] of files) {
		for (const p of [path, path.slice(0, -5)])
			assert.equal(await (await fetch(base + p)).text(), body);
	}
	const page = await fetch(`${base}/playground/`);
	assert.equal(page.status, 200);
	assert.match(page.headers.get("content-type") ?? "", /text\/html/);
	assert.match(await page.text(), /Jelajah Maulid/);
	assert.equal((await fetch(`${base}/v1/books/missing`)).status, 404);
	assert.equal(
		(await fetch(`${base}/v1/books`, { method: "POST" })).status,
		405,
	);
});

test("flag extraction artifacts with a one-based line reference", () => {
	for (const line of ["ـ", "ا�", "ا\u202b", "ا \u064e", "\u064fا"]) {
		assert.throws(
			() =>
				generate([
					{ ...book, sections: [{ ...section, bait: ["اختبار", line] }] },
				]),
			/fixture\/one\/bait\/2/,
		);
	}
});
test("preserve attached Arabic marks exactly", () => {
	const bait = ["اِخْتِبَارٌ"];
	const record = { ...book, sections: [{ ...section, bait }] };
	assert.equal(
		generate([record]).get("/v1/books/fixture.json"),
		JSON.stringify(record),
	);
});
test("drafts are isolated from release builds", () => {
	const draft = { ...book, source: { ...book.source, reviewed: false } };
	assert.throws(() => generate([draft]));
	assert.throws(() => generate([book], "preview"));
	assert.ok(generate([draft], "preview").has("/v1/books/fixture.json"));
});
test("preserve low noon before alif for preview and flag for release", () => {
	const sections = [{ ...section, bait: ["نَبِيٌّ \u08d9اسْتَخَرْتُه"] }];
	assert.throws(() => generate([{ ...book, sections }]), /Check Arabic/);
	const draft = {
		...book,
		sections,
		source: { ...book.source, reviewed: false },
	};
	assert.equal(
		generate([draft], "preview").get("/v1/books/fixture.json"),
		JSON.stringify(draft),
	);
});

test("reject unaligned translations", () => {
	assert.throws(
		() => generate([{ ...book, sections: [{ ...section, latin: [] }] }]),
		/Unaligned/,
	);
});
test("PTV Diba edition preserves all reading positions", async () => {
	const { readFileSync } = await import("node:fs");
	const input = JSON.parse(readFileSync("data/books.json", "utf8"));
	const result = generate(input).get("/v1/books/maulid-diba.json");
	assert.ok(result);
	const sections = JSON.parse(result).sections;
	assert.equal(sections.length, 29);
	assert.equal(sections[0].bait.length, 6);
	assert.equal(sections[16].kind, "mahalul-qiyam");
	assert.equal(sections[28].kind, "doa");
	let entries = 0;
	for (const s of sections) {
		entries += s.bait.length;
		for (const key of ["latin", "role"])
			assert.equal(s[key].length, s.bait.length);
	}
	assert.equal(entries, 153);
	assert.equal(sections[0].idTranslation.length, 6);
	assert.deepEqual(sections, input[0].sections);
});

test("all five editions export aligned Arabic, Latin and Indonesian readings", async () => {
	const { readFileSync } = await import("node:fs");
	const input = JSON.parse(readFileSync("data/books.json", "utf8"));
	const files = generate(input);
	assert.equal(input.length, 5);
	let count = 0;
	for (const book of input) {
		const output = JSON.parse(files.get(`/v1/books/${book.id}.json`) ?? "null");
		assert.deepEqual(output, book);
		for (const section of output.sections) {
			count += section.bait.length;
			assert.equal(section.latin.length, section.bait.length);
			assert.equal(section.idTranslation.length, section.bait.length);
			assert.ok(
				section.idTranslation.every((v: string) => v.trim().length > 0),
			);
		}
	}
	assert.equal(count, 747);
});

test("all section and entry files use one-based positions and preserve original text", async () => {
	const { readFileSync } = await import("node:fs");
	const books = JSON.parse(readFileSync("data/books.json", "utf8"));
	const files = generate(books);
	for (const b of books) {
		const root = `/v1/books/${b.id}/sections`;
		const list = JSON.parse(files.get(`${root}.json`) ?? "null");
		for (const [i, s] of b.sections.entries()) {
			assert.equal(list[i].entryCount, s.bait.length);
			const path = `${root}/${i + 1}`;
			assert.deepEqual(JSON.parse(files.get(`${path}.json`) ?? "null"), {
				...s,
				number: i + 1,
			});
			for (const [j, ar] of s.bait.entries()) {
				const row = JSON.parse(
					files.get(`${path}/entries/${j + 1}.json`) ?? "null",
				);
				assert.equal(row.bait, ar);
				assert.equal(row.latin, s.latin[j]);
				assert.equal(row.idTranslation, s.idTranslation[j]);
				assert.equal(row.sectionId, s.id);
				assert.equal(row.number, j + 1);
			}
		}
	}
});
test("HTTP text filters and Unicode search", async (t) => {
	const { readFileSync } = await import("node:fs");
	const files = generate(JSON.parse(readFileSync("data/books.json", "utf8")));
	const server = api(files).listen(0, "127.0.0.1");
	t.after(() => {
		server.close();
	});
	await once(server, "listening");
	const address = server.address();
	assert(address && typeof address === "object");
	const get = (path: string, method = "GET") =>
		fetch(`http://127.0.0.1:${address.port}/v1/${path}`, { method });
	const bookPath = "books/maulid-diba";
	const entry = `${bookPath}/sections/17/entries/2`;
	const ar = await (await get(`${entry}.json?lang=ar`)).json();
	assert.ok(ar.bait.includes("يَ"));
	assert.equal(ar.latin, undefined);
	assert.equal(ar.idTranslation, undefined);
	const latin = await (await get(`${bookPath}/sections/17?lang=latin`)).json();
	assert.equal(latin.bait, undefined);
	assert.match(latin.latin[1], /nabî/);
	const id = await (await get(`${bookPath}?lang=id`)).json();
	assert.equal(id.sections[0].bait, undefined);
	assert.ok(id.sections[0].idTranslation.length);
	const search = "search?q=يا+نبي+سلام&book=maulid-diba&lang=ar";
	const hits = await (await get(search)).json();
	assert.ok(hits.results.some((row: typeof ar) => row.bait === ar.bait));
	assert.ok(
		hits.results.every(
			(row: typeof ar) => row.bookId === "maulid-diba" && !row.latin,
		),
	);
	const first = await (await get("search?q=Baginda&lang=id")).json();
	const second = await (
		await get("search?q=baginda&lang=id&limit=1&offset=1")
	).json();
	assert.deepEqual(second.results, [first.results[1]]);
	assert.ok(
		(await (await get("search?q=ya+nabi&lang=latin")).json()).total > 0,
	);
	assert.equal((await (await get("search?q=zzzzqqqq")).json()).total, 0);
	for (const path of [
		"search",
		"search?q=---",
		"search?q=x&limit=101",
		"search?q=x&offset=-1",
		`${entry}?lang=fr`,
	])
		assert.equal((await get(path)).status, 400);
	for (const path of [
		`${bookPath}/sections/0`,
		`${entry}999`,
		"search?q=a&book=missing",
	])
		assert.equal((await get(path)).status, 404);
	const head = await get(search, "HEAD");
	assert.equal(head.status, 200);
	assert.equal(await head.text(), "");
});
