import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { Ajv } from "ajv";

const validate = new Ajv({ allErrors: true }).compile(
	JSON.parse(readFileSync(new URL("../schema.json", import.meta.url), "utf8")),
);
function unique(rows: { id: string }[]) {
	if (new Set(rows.map((row) => row.id)).size !== rows.length)
		throw Error("Duplicate ID");
}
export function generate(input: unknown) {
	if (!validate(input)) throw Error(JSON.stringify(validate.errors));
	const books = input as {
		id: string;
		title: string;
		author: string;
		sections: { id: string }[];
	}[];
	unique(books);
	const files = new Map<string, string>();
	for (const book of books) {
		unique(book.sections);
		files.set(`/v1/books/${book.id}.json`, JSON.stringify(book));
	}
	files.set(
		"/v1/books.json",
		JSON.stringify(
			books.map(({ id, title, author }) => ({ id, title, author })),
		),
	);
	return files;
}
if (import.meta.main) {
	const files = generate(JSON.parse(readFileSync("data/books.json", "utf8")));
	rmSync("dist/v1", { recursive: true, force: true });
	mkdirSync("dist/v1/books", { recursive: true });
	for (const [path, json] of files) writeFileSync(`dist${path}`, json);
}
