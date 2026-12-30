import { plainArabic, normalize, phonetic } from "../sdk/src/reading.ts";
const fields = { ar: "bait", latin: "latin", id: "idTranslation" } as const;
type Field = (typeof fields)[keyof typeof fields];
type Entry = {
	bookId: string;
	bait: string;
	latin?: string | null;
	idTranslation?: string;
};
function project(row: object, field?: Field, plain = false) {
	const data = { ...row } as Record<string, unknown>;
	if (plain) {
		if (typeof data.bait === "string") data.bait = plainArabic(data.bait);
		else if (Array.isArray(data.bait)) data.bait = data.bait.map(plainArabic);
	}
	if (plain || (field && field !== "bait")) {
		const adjust = (item: {
			repeatPhrase?: { text: string; count: number };
		}) => {
			if (item.repeatPhrase) {
				if (field && field !== "bait") delete item.repeatPhrase;
				else item.repeatPhrase.text = plainArabic(item.repeatPhrase.text);
			}
		};
		if (data.cue) {
			data.cue = structuredClone(data.cue);
			adjust(data.cue as Parameters<typeof adjust>[0]);
		}
		if (Array.isArray(data.cues)) data.cues.forEach(adjust);
	}
	return Object.fromEntries(
		Object.entries(data).filter(
			([key]) =>
				!field || !Object.values<string>(fields).includes(key) || key === field,
		),
	);
}

export function router(files: Map<string, string>) {
	const index = Array.from(files)
		.filter(([path]) => path.includes("/entries/"))
		.map(([, json]) => {
			const entry: Entry = JSON.parse(json);
			return {
				entry,
				smart: phonetic(normalize(entry.latin ?? "")),
				text: {
					bait: normalize(entry.bait),
					latin: normalize(entry.latin ?? ""),
					idTranslation: normalize(entry.idTranslation ?? ""),
				},
			};
		});
	return (url: string): [number, string] => {
		const [raw, query] = url.split(/\?(.*)/s);
		const path = raw.replace(/\.json$/, "");
		const params = new URLSearchParams(query);
		const arabic = params.get("arabic") ?? "original";
		if (!["plain", "original"].includes(arabic))
			return [400, '{"error":"Invalid arabic mode"}'];
		const plain = arabic === "plain";
		const lang = params.get("lang");
		if (lang !== null && !Object.hasOwn(fields, lang))
			return [400, JSON.stringify({ error: "lang must be ar, latin or id" })];
		const field =
			lang === null ? undefined : fields[lang as keyof typeof fields];
		const missing: [number, string] = [404, '{"error":"Not found"}'];
		if (path === "/v1/search") {
			const q = normalize(params.get("q") ?? "");
			const book = params.get("book");
			if (book !== null && !index.some((r) => r.entry.bookId === book))
				return missing;
			const limit = Number(params.get("limit") ?? 20);
			const offset = Number(params.get("offset") ?? 0);
			if (
				!q ||
				q.length > 200 ||
				!Number.isInteger(limit) ||
				limit < 1 ||
				limit > 100 ||
				!Number.isSafeInteger(offset) ||
				offset < 0
			)
				return [
					400,
					JSON.stringify({
						error:
							"Supply q (1-200 letters or digits), limit (1-100) and nonnegative offset",
					}),
				];
			const match = params.get("match") ?? "smart";
			if (!["smart", "exact"].includes(match))
				return [400, '{"error":"Invalid match mode"}'];
			const key = phonetic(q);
			const fuzzy =
				match === "smart" &&
				(!field || field === "latin") &&
				/^[a-z]{4,}$/.test(key);
			const hits = index.filter(
				({ entry, text, smart }) =>
					(book === null || book === entry.bookId) &&
					((fuzzy && smart.includes(key)) ||
						(field
							? text[field].includes(q)
							: Object.values(text).some((t) => t.includes(q)))),
			);
			return [
				200,
				JSON.stringify({
					total: hits.length,
					offset,
					limit,
					results: hits
						.slice(offset, offset + limit)
						.map((r) => project(r.entry, field, plain)),
				}),
			];
		}
		const body = files.get(`${path}.json`);
		if (body === undefined) return missing;
		if (!field && !plain) return [200, body];
		const data = JSON.parse(body);
		if (Array.isArray(data)) return [200, body];
		if (data.sections) {
			data.sections = data.sections.map((s: object) =>
				project(s, field, plain),
			);
			return [200, JSON.stringify(data)];
		}
		return [200, JSON.stringify(project(data, field, plain))];
	};
}
