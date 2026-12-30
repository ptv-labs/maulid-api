const all = [...document.querySelectorAll("section")],
	menu = document.querySelector("nav select");
const mode = document.querySelector("#mode"),
	bar = document.querySelector("progress");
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
