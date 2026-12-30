"""Build offline readers. Run from the repository root."""
from html import escape as e
import json
import os
from pathlib import Path

STYLE = """
#cek summary{cursor:pointer;padding:10px 0;font-weight:600}
#cek{padding:24px 6%}#cek textarea{display:block;box-sizing:border-box;width:100%;margin:12px 0;font:inherit}
#cek output{display:block;padding:10px 0}
*{box-sizing:border-box}body{margin:auto;max-width:690px;background:#faf8f0;color:#153e35;font:16px/1.65 system-ui;--arab:29px}header{background:#114c41;color:#fff9e9;padding:24px 6%;border-bottom:3px solid #d4a252}small{font-size:11px;letter-spacing:2px;font-weight:700;color:#ffdd96}h1,h2{font:normal 40px Georgia,serif;margin:6px 0}h2{font-size:28px;line-height:1.24}nav{position:sticky;top:0;padding:10px 5%;background:#faf8f0;border-bottom:1px solid #ddd8ca;z-index:1}select,button{font:inherit;font-size:15px;color:inherit;background:white;border:1px solid #c9d3c9;border-radius:10px;min-height:44px}select{width:100%;padding:0 9px;margin-bottom:8px}div{display:flex;gap:5px}button{flex:auto;padding:0 6px}button[aria-pressed=true],a{background:#15584a;color:white}section,footer{padding:24px 6%;scroll-margin-top:128px;overflow-wrap:anywhere}article{border-bottom:1px solid #dedbcf;padding:17px 0}p{margin:10px 0;white-space:pre-line}p[lang=ar]{font:var(--arab)/2 'Noto Naskh Arabic','Geeza Pro',serif;color:#162923}.latin{color:#86601e;font-style:italic}.noLatin .latin,.noArti .arti{display:none}b{font-size:12px;letter-spacing:1px;color:#86601e}a{display:block;padding:13px;margin-top:20px;text-align:center;text-decoration:none;border-radius:12px}footer{font-size:14px}progress{width:100%;accent-color:#b99042;height:6px;display:block;margin-top:7px}
"""
SCRIPT = r"""
const checker=document.querySelector('#cek'), sample=checker.querySelector('textarea');
const clean=text=>text.normalize('NFD').toLowerCase().replace(/[\p{M}ـ]/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
let readings;
sample.addEventListener('input',()=>{
 const q=clean(sample.value), result=checker.querySelector('output');
 if(!q){result.textContent='';return}
 if(q.length<24){result.textContent='Tempel potongan yang lebih panjang, minimal 24 karakter.';return}
 readings??=Array.from(document.querySelectorAll('section'),(section,i)=>({
   name:'Bacaan '+(i+1)+' · '+section.querySelector('h2').textContent,
   texts:['p[lang=ar]','p.arti'].map(sel=>clean(Array.from(section.querySelectorAll('article '+sel),p=>p.textContent).join(' ')))
 }));
 const matches=readings.filter(r=>r.texts.some(t=>(' '+t+' ').includes(' '+q+' ')));
 result.textContent=matches.length?'Cocok dengan '+matches.map(m=>m.name).join(', '):'Potongan ini tidak ditemukan dalam kitab ini.';
});
function openCheck(){if(location.hash==='#cek')checker.open=true}
addEventListener('hashchange',openCheck);openCheck();
let size=29;
function resizeAr(d){size=Math.max(23,Math.min(44,size+d));document.body.style.setProperty('--arab',size+'px')}
function togglePart(b,c){b.setAttribute('aria-pressed',!document.body.classList.toggle(c))}
const sections=[...document.querySelectorAll('section')],menu=document.querySelector('select');
function sync(){let i=Math.max(0,sections.findLastIndex(s=>s.getBoundingClientRect().top<=145));menu.selectedIndex=i;document.querySelector('progress').value=i+1}
addEventListener('scroll',sync,{passive:true});sync()
"""
ROUTES = {"maulid-diba":"index.html","simthuddurar":"simtud/index.html","barzanji":"barzanji/index.html","burdah":"burdah/index.html","adhiyaul-lami":"adhiya/index.html"}

def render(book, root, links):
    sections = book["sections"]
    total = len(sections)
    title = e(book["title"])
    editor = e(book["source"]["credits"]["editionEditor"])
    review = '<br><span class="arti" style="font-size:14px">Terjemahan sudah ditashih</span>' if book["source"].get("translationStatus", "").startswith("All Indonesian translations reviewed") else ""
    status = "EDISI PTV" if book["source"]["reviewed"] else "PRATINJAU"
    parts = [f"""<!doctype html><html lang=id><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>{title} · PTV Labs</title><style>{STYLE}
header a{{display:inline-block;font-size:14px;margin:12px 8px 0 0;padding:6px 10px;border:1px solid #ffffff55}}
</style><header><small>PTV LABS　✧　{status}</small><h1>{title}</h1>{e(book['author'])}<br><span style="font-size:14px;color:#ffdd96">Penyunting edisi PTV Labs · {editor}</span>{review}<br>{links}</header>
<nav><select aria-label="Pilih bacaan" onchange="location.hash=this.value">"""]
    for i,s in enumerate(sections,1):
        parts.append(f'<option value="{s["id"]}">{i:02} · {e(s["title"].split(" (sisipan")[0])}</option>')
    parts.append("""</select><div><button aria-pressed=true onclick="togglePart(this,'noLatin')">Latin</button>""")
    parts.append("""<button aria-pressed=true onclick="togglePart(this,'noArti')">Arti</button>""")
    parts.append("""<button onclick="resizeAr(-3)" aria-label="Perkecil Arab">A−</button><button onclick="resizeAr(3)" aria-label="Perbesar Arab">A+</button></div>""")
    parts.append(f'<progress value=1 max={total}></progress></nav>')
    for i,s in enumerate(sections,1):
        parts.append(f'<section id="{s["id"]}"><b>BACAAN {i:02} / {total}</b><h2>{e(s["title"])}</h2>')
        if s.get("title_arabic"):
            parts.append(f'<p lang=ar dir=rtl>{e(s["title_arabic"])}</p>')
        translations = s["idTranslation"]
        if translations is not None and len(translations)!=len(s["bait"]):
            raise ValueError(s["id"])
        for j,(ar,latin) in enumerate(zip(s["bait"],s["latin"],strict=True)):
            parts.append(f'<article><p lang=ar dir=rtl>{e(ar)}</p><p class=latin>{e(latin or "")}</p>')
            if translations:
                parts.append(f'<p class=arti>{e(translations[j])}</p>')
            parts.append('</article>')
        target = sections[i%total]["id"]
        label = "Bacaan berikutnya →" if i<total else "Kembali ke awal ↑"
        parts.append(f'<a href="#{target}">{label}</a></section>')
    parts.append("""<details id="cek"><summary>Cocokkan teks dengan kitab ini</summary>
<label for="sample">Tempel potongan Arab atau terjemahan dari satu bacaan. Pemeriksaan dilakukan di perangkatmu.</label>
<textarea rows="4" dir="auto" id="sample" autocomplete="off"></textarea>
<output for="sample" aria-live="polite"></output>
Harakat dan tanda baca diabaikan. Teks yang sama dapat muncul di banyak edisi. Kecocokan tidak membuktikan penggunaan API PTV.</details>""")
    parts.append(f'<footer id="kredit"><strong>{editor}</strong><br>Penyunting edisi PTV Labs</footer><script>{SCRIPT}</script></html>')
    path = root/ROUTES[book["id"]]
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_text("\n".join(parts),encoding="utf8")

root = Path("reader")
books = json.loads(Path("data/books.json").read_text())
for book in books:
    folder = (root / ROUTES[book["id"]]).parent
    links = " ".join(
        f'<a href="{Path(os.path.relpath(root / ROUTES[x["id"]], folder)).as_posix()}">{e(x["title"])}</a>'
        for x in books if x != book
    )
    render(book, root, links)
