export const modes = [
	"full",
	"short",
	"mahalul-qiyam",
	"doa",
	"without-tawassul",
] as const;
export type Mode = (typeof modes)[number];
export type Role = "heading" | "reading" | "response";
export interface Section {
	id: string;
	title: string;
	kind: string;
	bait: string[];
	latin?: (string | null)[];
	idTranslation?: string[];
	role?: string[];
}
export interface Cue {
	recitation: "leader" | "congregation" | "heading";
	standing: boolean;
	repeat: number;
	repeatPhrase?: { text: string; count: number };
}
export type ReadingSection = Section & { number: number; cues: Cue[] };
export function plainArabic(s: string) {
	// Preserve precomposed letters with hamza or madda.
	return s
		.normalize("NFC")
		.replace(
			/[ـ\u0610-\u061a\u064b-\u0652\u0656-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7\u06e8\u06ea-\u06ed\u08d3-\u08e1\u08e3-\u08ff]/gu,
			"",
		);
}
export function cue(s: Section, i: number): Cue {
	const text = s.bait[i],
		role = s.role?.[i];
	const standing = s.kind === "mahalul-qiyam";
	const recitation =
		role === "heading"
			? "heading"
			: standing || role === "response"
				? "congregation"
				: "leader";
	const result: Cue = {
		standing,
		recitation,
		repeat: role === "heading" ? 0 : 1,
	};
	const mark = /×([٣٤])/u.exec(text);
	if (mark) {
		const count = mark[1] === "٣" ? 3 : 4;
		const prefix = text.slice(0, mark.index).trim();
		const start = Math.max(prefix.lastIndexOf("﴿"), prefix.lastIndexOf("("));
		if (start >= 0)
			result.repeatPhrase = { text: prefix.slice(start + 1).trim(), count };
		else result.repeat = count;
	}
	return result;
}
export function composeReading(
	book: { sections: Section[] },
	mode: Mode = "full",
): ReadingSection[] {
	if (!modes.includes(mode)) throw new RangeError("Unknown reading mode");
	const hasQiyam = book.sections.some((s) => s.kind === "mahalul-qiyam");
	return book.sections.flatMap((s, i) => {
		const keep =
			mode === "full" ||
			(mode === "short"
				? i < 2 ||
					s.kind === "doa" ||
					s.kind === "mahalul-qiyam" ||
					(!hasQiyam && s.id === "burdah-03")
				: mode === "without-tawassul"
					? i > 0
					: s.kind === mode);
		if (!keep) return [];
		return [
			{
				...structuredClone(s),
				number: i + 1,
				cues: s.bait.map((_, j) => cue(s, j)),
			},
		];
	});
}

export const phonetic = (s: string) =>
	s
		.replace(/['’‘]/g, "")
		.replace(/\s+/g, "")
		.replace(/sy|sh/g, "s")
		.replace(/dz|dh|zh|z/g, "z")
		.replace(/kh|q/g, "k")
		.replace(/th|ts/g, "t")
		.replace(/oe/g, "u")
		.replace(/o/g, "a")
		.replace(/([a-z])\1+/g, "$1");
export const normalize = (value: string) =>
	value
		.normalize("NFD")
		.toLowerCase()
		.replace(/[\p{M}ـ]/gu, "")
		.replace(/[’‘'ʻʿ]/gu, "")
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
