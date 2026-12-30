import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { Ajv } from "ajv";

const schema = JSON.parse(
	readFileSync(new URL("../schema.json", import.meta.url), "utf8"),
);
const validate = new Ajv({ allErrors: true }).compile(schema);
const draft = structuredClone(schema);
const source = draft.items.properties.source;
source.properties.reviewed.const = false;
source.required = source.required.filter((key: string) => key !== "reviewer");
const validateDraft = new Ajv({ allErrors: true }).compile(draft);
function unique(rows: { id: string }[]) {
	if (new Set(rows.map((row) => row.id)).size !== rows.length)
		throw Error("Duplicate ID");
}
export function generate(
	input: unknown,
	mode: "release" | "preview" = "release",
) {
	const check = mode === "preview" ? validateDraft : validate;
	if (!check(input)) throw Error(JSON.stringify(check.errors));
	const books = input as {
		id: string;
		title: string;
		author: string;
		sections: {
			id: string;
			bait: string[];
			latin?: (string | null)[];
			idTranslation?: string[];
			role?: string[];
		}[];
	}[];
	unique(books);
	const files = new Map<string, string>();
	for (const book of books) {
		unique(book.sections);
		for (const section of book.sections) {
			for (const key of ["latin", "idTranslation", "role"] as const) {
				if (section[key] && section[key].length !== section.bait.length)
					throw Error(`Unaligned ${key} in ${book.id}/${section.id}`);
			}
			for (const [index, line] of section.bait.entries()) {
				// Report extraction artifacts without changing the source reading.
				// Keep the editorial low noon before alif intact in approved readings.
				const reading =
					book.id === "barzanji" && section.id === "barzanji-02"
						? line.replace("مُحَمَّدٌ ࣙ بْنُ", "مُحَمَّدٌ بْنُ")
						: line;
				const inspected =
					mode === "preview" ||
					book.id === "simthuddurar" ||
					book.id === "barzanji" ||
					(book.id === "maulid-diba" && section.id === "diba-06" && index === 0)
						? reading.replace(/ (?:\u08D9)(?=ا)/gu, " ")
						: line;
				if (
					!/[\u0621-\u063a\u0641-\u064a]/u.test(line) ||
					/[\uFFFD\u202A-\u202E\u2066-\u2069]|(?:^|\s)\p{M}/u.test(inspected)
				) {
					throw Error(
						`Check Arabic text at ${book.id}/${section.id}/bait/${index + 1}`,
					);
				}
			}
		}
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
