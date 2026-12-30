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
	assert.equal((await fetch(`${base}/v1/books/missing`)).status, 404);
	assert.equal(
		(await fetch(`${base}/v1/books`, { method: "POST" })).status,
		405,
	);
});
