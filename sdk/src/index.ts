import type {
	Cue,
	Mode,
	ReadingSection,
	Section,
	Tawassul,
	Role,
} from "./reading.ts";
export * from "./reading.ts";
export interface Summary {
	id: string;
	title: string;
	author: string;
}
export interface Book extends Summary {
	source: Record<string, unknown>;
	sections: Section[];
}
export interface Metadata extends Summary {
	titleArabic: string;
	authorArabic: string;
	biography: string;
	region: string;
	history: string;
	genre: string;
	entryCount: number;
	sectionCount: number;
	hasQiyam: boolean;
}
export interface Plan {
	bookId: string;
	mode: Mode;
	sections: ReadingSection[];
	custom?: boolean;
}
export interface Entry {
	bookId: string;
	sectionId: string;
	number: number;
	sectionNumber: number;
	role: Role;
	cue: Cue;
	bait?: string;
	latin?: string | null;
	idTranslation?: string;
}
export interface Revision {
	commit?: string;
	version?: string;
	summary: string;
	changes?: {
		sectionId: string;
		entry: number;
		field: string;
		before: string;
		after: string;
	}[];
}
export interface Quality {
	bookId: string;
	entries: number;
	warnings: { sectionId: string; entry: number; issue: string }[];
}
export interface SearchOptions {
	lang?: "ar" | "latin" | "id";
	book?: string;
	offset?: number;
	limit?: number;
	match?: "exact" | "smart";
	arabic?: "plain" | "original";
}
export class ApiError extends Error {
	readonly status: number;
	constructor(status: number) {
		super(`Maulid API returned HTTP ${status}`);
		this.status = status;
	}
}
export function createClient(
	baseURL = "http://127.0.0.1:3000/v1",
	transport: typeof fetch = globalThis.fetch,
) {
	const base = baseURL.replace(/\/+$/, "");
	const book = (id: string) => {
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
			throw new RangeError("Invalid book ID");
		return `books/${id}`;
	};
	const number = (n: number) => {
		if (!Number.isSafeInteger(n) || n < 1)
			throw new RangeError("Expected a positive position");
		return n;
	};
	async function request<T>(
		path: string,
		params: object = {},
		body?: object,
	): Promise<T> {
		const query = new URLSearchParams();
		for (const [key, v] of Object.entries(params))
			if (v !== undefined) query.set(key, String(v));
		const response = await transport(
			`${base}/${path}${query.size ? `?${query}` : ""}`,
			body
				? {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(body),
					}
				: undefined,
		);
		if (!response.ok) throw new ApiError(response.status);
		return response.json() as Promise<T>;
	}
	return {
		listBooks: () => request<Summary[]>("books"),
		getBook: (id: string, arabic: "original" | "plain" = "original") =>
			request<Book>(book(id), { arabic }),
		getMetadata: (id: string) => request<Metadata>(`${book(id)}/metadata`),
		getQuality: (id: string) => request<Quality>(`${book(id)}/quality`),
		getRevisions: (id: string) => request<Revision[]>(`${book(id)}/revisions`),
		listSections: (id: string) =>
			request<
				{
					id: string;
					title: string;
					kind: string;
					number: number;
					entryCount: number;
				}[]
			>(`${book(id)}/sections`),
		getSection: (id: string, n: number) =>
			request<Section & { number: number }>(
				`${book(id)}/sections/${number(n)}`,
			),
		getEntry: (
			id: string,
			n: number,
			m: number,
			options: Pick<SearchOptions, "lang" | "arabic"> = {},
		) =>
			request<Entry>(
				`${book(id)}/sections/${number(n)}/entries/${number(m)}`,
				options,
			),
		search: (q: string, options: SearchOptions = {}) =>
			request<{
				total: number;
				limit: number;
				offset: number;
				results: Entry[];
			}>("search", { ...options, q }),
		getReading: (
			id: string,
			mode: Mode = "full",
			arabic: "original" | "plain" = "original",
		) =>
			request<Plan>(`${book(id)}/readings/${encodeURIComponent(mode)}`, {
				arabic,
			}),
		customReading: (
			id: string,
			tawassul: Tawassul[],
			mode: "short" | "full" = "full",
		) => request<Plan>(`${book(id)}/readings/custom`, {}, { mode, tawassul }),
	};
}
export const { getBook } = createClient();
