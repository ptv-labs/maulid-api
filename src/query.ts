const fields = { ar: "bait", latin: "latin", id: "idTranslation" } as const;
type Field = (typeof fields)[keyof typeof fields];
type Entry = {
	bookId: string;
	bait: string;
	latin?: string | null;
	idTranslation?: string;
};
const normalize = (value: string) =>
	value
		.normalize("NFD")
		.toLowerCase()
		.replace(/[\p{M}ـ]/gu, "")
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();

function project(row: object, field?: Field) {
	return Object.fromEntries(
		Object.entries(row).filter(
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
			const hits = index.filter(
				({ entry, text }) =>
					(book === null || book === entry.bookId) &&
					(field
						? text[field].includes(q)
						: Object.values(text).some((t) => t.includes(q))),
			);
			return [
				200,
				JSON.stringify({
					total: hits.length,
					offset,
					limit,
					results: hits
						.slice(offset, offset + limit)
						.map((r) => project(r.entry, field)),
				}),
			];
		}
		const body = files.get(`${path}.json`);
		if (body === undefined) return missing;
		if (!field) return [200, body];
		const data = JSON.parse(body);
		if (Array.isArray(data)) return [200, body];
		if (data.sections) {
			data.sections = data.sections.map((s: object) => project(s, field));
			return [200, JSON.stringify(data)];
		}
		return [200, JSON.stringify(project(data, field))];
	};
}
