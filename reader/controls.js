const all = [...document.querySelectorAll("section")],
	menu = document.querySelector("nav select");
const mode = document.querySelector("#mode"),
	bar = document.querySelector("progress");
const original = all[0].cloneNode(true);
const settings = document.querySelector("#settings");
const plain = document.querySelector("#plain");
let visible = [];
function sync() {
	const i = Math.max(
		0,
		visible.findLastIndex((s) => s.getBoundingClientRect().top <= 145),
	);
	menu.selectedIndex = i;
	bar.value = i + 1;
}
function display() {
	visible = all.filter(
		(s) => !(s.hidden = !s.dataset.modes.split(" ").includes(mode.value)),
	);
	menu.replaceChildren(
		...visible.map((s) => new Option(s.querySelector("h2").textContent, s.id)),
	);
	bar.max = visible.length;
	visible.forEach((s, i) => {
		const a = s.querySelector("a");
		a.href = "#" + visible[(i + 1) % visible.length].id;
		a.textContent =
			i === visible.length - 1 ? "Kembali ke awal ↑" : "Bacaan berikutnya →";
	});
	if (all[0].hidden && settings.open)
		document.querySelector("#custom").open = false;
	document.querySelector("#custom").hidden = all[0].hidden;
	sync();
}
mode.onchange = display;
document.querySelector("#guide").onchange = (e) =>
	document.body.classList.toggle("guided", e.target.checked);
function renderArabic() {
	document.querySelectorAll("article [lang=ar]").forEach((p) => {
		if (!p.dataset.original) p.dataset.original = p.textContent;
		p.textContent = plain.checked
			? plainArabic(p.dataset.original)
			: p.dataset.original;
	});
}
plain.onchange = renderArabic;
const fields = document.querySelector("#fields");
function row(ar = "", latin = "", id = "") {
	const group = document.createElement("fieldset");
	for (const [name, value] of [
		["Arab", ar],
		["Latin (opsional)", latin],
		["Terjemahan", id],
	]) {
		const label = document.createElement("label"),
			input = document.createElement("textarea");
		label.textContent = name;
		input.dir = name === "Arab" ? "rtl" : "ltr";
		input.value = value;
		label.append(input);
		group.append(label);
	}
	const remove = document.createElement("button");
	remove.textContent = "Hapus bagian ini";
	remove.onclick = () => group.remove();
	group.append(remove);
	fields.append(group);
}
function fill() {
	fields.replaceChildren();
	original
		.querySelectorAll("article")
		.forEach((a) =>
			row(...[...a.querySelectorAll("p")].map((p) => p.textContent)),
		);
}
function replaceOpening(section) {
	all[0].replaceWith(section);
	all[0] = section;
	readings = undefined;
	search.value = "";
	matches.replaceChildren();
	sample.value = "";
	checker.querySelector("output").textContent = "";
	renderArabic();
	display();
	settings.open = false;
	section.scrollIntoView();
}
document.querySelector("#add").onclick = () => {
	if (fields.children.length < 50) {
		row();
		fields.lastElementChild.querySelector("textarea").focus();
	}
};
document.querySelector("#restore").onclick = () => {
	fill();
	replaceOpening(original.cloneNode(true));
};
document.querySelector("#apply").onclick = () => {
	const rows = [...fields.children].map((group) => {
		const [arabic, latin, translation] = [
			...group.querySelectorAll("textarea"),
		].map((f) => f.value.trim());
		return { arabic, latin: latin || undefined, translation };
	});
	try {
		customOpening(rows);
	} catch {
		document.querySelector("#warning").textContent =
			"Isi 1–50 bagian. Tiap bagian perlu tulisan Arab dan terjemahan, maksimal 4.000 karakter per kolom.";
		return;
	}
	document.querySelector("#warning").textContent = "";
	const opening = original.cloneNode(true);
	opening.querySelectorAll("article").forEach((a) => a.remove());
	opening.querySelector("h2").textContent = "Tawassul pribadi";
	for (const r of rows) {
		const a = original.querySelector("article").cloneNode(true);
		const [ar, latin, id] = a.querySelectorAll("p");
		ar.textContent = r.arabic;
		latin.textContent = r.latin || "";
		id.textContent = r.translation;
		opening.querySelector("a").before(a);
	}
	replaceOpening(opening);
};
fill();
display();
addEventListener("scroll", sync, { passive: true });

const search = document.querySelector("#find"),
	matches = document.querySelector("#matches");
search.oninput = () => {
	matches.replaceChildren();
	const term = normalize(search.value);
	if (!term) return;
	const folded = phonetic(term);
	let count = 0;
	for (const [i, s] of all.entries()) {
		for (const [j, a] of [...s.querySelectorAll("article")].entries()) {
			const words = [...a.querySelectorAll("p")].map((p) =>
				normalize(p.textContent),
			);
			if (
				!words.some((v) => v.includes(term)) &&
				!(/^[a-z]{4,}$/.test(folded) && phonetic(words[1]).includes(folded))
			)
				continue;
			count++;
			if (count > 10) continue;
			const result = document.createElement("button");
			result.textContent =
				i +
				1 +
				" · " +
				s.querySelector("h2").textContent +
				" — Entri " +
				(j + 1);
			result.onclick = () => {
				if (s.hidden) {
					mode.value = "full";
					display();
				}
				settings.open = false;
				a.scrollIntoView();
				a.tabIndex = -1;
				a.focus({ preventScroll: true });
			};
			matches.append(result);
		}
	}
	matches.prepend(
		count + " hasil" + (count > 10 ? " · 10 pertama ditampilkan" : ""),
	);
};
