import { readFileSync } from "node:fs";
import { composeReading, modes, type Section } from "../sdk/src/reading.ts";
const profiles = JSON.parse(
	readFileSync(new URL("../data/profiles.json", import.meta.url), "utf8"),
);
type Book = { id: string; title: string; author: string; sections: Section[] };
export function audit(book: Book) {
	const warnings: { sectionId: string; entry: number; issue: string }[] = [];
	let entries = 0;
	for (const s of book.sections) {
		for (const [i, ar] of s.bait.entries()) {
			entries++;
			const where = { sectionId: s.id, entry: i + 1 };
			const latin = s.latin?.[i],
				id = s.idTranslation?.[i];
			if (
				!id?.trim() ||
				latin === undefined ||
				latin?.trim() === "" ||
				!s.role?.[i]
			)
				throw Error(`Missing text or role at ${book.id}/${s.id}/${i + 1}`);
			if (/[\ufffd\u202a-\u202e\u2066-\u2069]/u.test(id + (latin ?? "")))
				throw Error(`Invalid character at ${book.id}/${s.id}/${i + 1}`);
			if (latin === null) warnings.push({ ...where, issue: "missing-latin" });
			if (/\b([a-z]{3,})\s+\1\b/i.test(id))
				warnings.push({ ...where, issue: "repeated-word" });
			if (
				/([\u064b-\u0652])\1/u.test(ar) ||
				/[\u064b-\u0650\u0652]{2}/u.test(ar)
			)
				warnings.push({ ...where, issue: "check-vowel-marks" });
			if (/(?:^|\s)\p{M}/u.test(ar))
				warnings.push({ ...where, issue: "detached-mark" });
			if (/\b\w+[A-Z][a-z]+\b/u.test(id))
				warnings.push({ ...where, issue: "check-word-boundary" });
		}
	}
	return { bookId: book.id, entries, warnings };
}
export function addCatalog(
	files: Map<string, string>,
	book: Book,
	root: string,
) {
	if (!Object.hasOwn(profiles, book.id)) return;
	const { revisions, ...profile } = profiles[book.id];
	for (const key of [
		"titleArabic",
		"authorArabic",
		"biography",
		"readingGuide",
		"history",
		"region",
		"genre",
	])
		if (!profile[key]?.trim()) throw Error(`Missing ${key} in ${book.id}`);
	const report = audit(book);
	const put = (route: string, data: unknown) =>
		files.set(`${root}/${route}.json`, JSON.stringify(data));
	put("metadata", {
		id: book.id,
		title: book.title,
		author: book.author,
		...profile,
		sectionCount: book.sections.length,
		entryCount: report.entries,
		hasQiyam: book.sections.some((s) => s.kind === "mahalul-qiyam"),
	});
	put("revisions", revisions);
	put("quality", report);
	for (const mode of modes) {
		const sections = composeReading(book, mode);
		put(`readings/${mode}`, { bookId: book.id, mode, sections });
	}
}
