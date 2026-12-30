"""Build offline readers. Run from the repository root."""
from html import escape as e
import json
import os
from pathlib import Path

STYLE = """
#about{margin:14px 6%;padding:12px 15px;border:1px solid #d6cfb9;border-radius:14px;background:#fffdf7;scroll-margin-top:12px}
#about h3{font:normal 23px Georgia,serif;color:#15584a;margin:22px 0 8px}
#about p{line-height:1.8}
#about p[lang=ar]{text-align:center;line-height:1.75;font-size:24px}
#about .byline{text-align:center;font-size:15px;color:#76511d}
#settings{margin:14px 6%;padding:12px 15px;border:1px solid #d6cfb9;border-radius:14px;background:#fffdf7}
#settings #find{box-sizing:border-box;width:100%;height:46px;border:1px solid #bfcabe;border-radius:10px;padding:8px;font:inherit}
#matches button{display:block;width:100%;text-align:left}
article{scroll-margin-top:145px}
summary{cursor:pointer;font-weight:600;line-height:2}
#settings label{display:block;margin-top:10px}
#settings button{padding:8px 12px;margin:5px 0}
#settings input{width:18px;height:18px;vertical-align:middle;accent-color:#15584a}
.cue{display:none}.guided .cue{display:block;font-size:13px;color:#865319}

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
function openCheck(){
 if(location.hash==='#cek')checker.open=true;
 if(location.hash==='#about')document.getElementById('about').open=true;
}
addEventListener('hashchange',openCheck);openCheck();
let size=29;
function resizeAr(d){size=Math.max(23,Math.min(44,size+d));document.body.style.setProperty('--arab',size+'px')}
function togglePart(b,c){b.setAttribute('aria-pressed',!document.body.classList.toggle(c))}
"""
SCRIPT += Path('sdk/dist/reading.js').read_text().replace("export ", "") + "\n" + Path("reader/controls.js").read_text()
ROUTES = {"maulid-diba":"index.html","simthuddurar":"simtud/index.html","barzanji":"barzanji/index.html","burdah":"burdah/index.html","adhiyaul-lami":"adhiya/index.html"}

def render(book, root, links):
    sections = book["sections"]
    base=Path('dist/v1/books')/book['id']
    profile=json.loads((base/'metadata.json').read_text())
    plans={f.stem:json.loads(f.read_text())['sections'] for f in sorted((base/'readings').glob('*.json'))}
    modes={'full':'Lengkap','short':'Ringkas','mahalul-qiyam':'Mahalul Qiyam','doa':'Do’a saja','without-tawassul':'Tanpa tawassul'}
    options=''.join(f'<option value="{k}">{v}</option>' for k,v in modes.items() if plans[k])
    total = len(sections)
    title = e(book["title"])
    editor = e(book["source"]["credits"]["editionEditor"])
    status = "EDISI PTV" if book["source"]["reviewed"] else "PRATINJAU"
    parts = [f"""<!doctype html><html lang=id><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>{title} · PTV Labs</title><style>{STYLE}
header a{{display:inline-block;font-size:14px;margin:12px 8px 0 0;padding:6px 10px;border:1px solid #ffffff55}}
</style><header><small>PTV LABS　✧　{status}</small><h1>{title}</h1>{e(book['author'])}<br>{links}</header>
<details id="settings"><summary>Atur bacaan</summary>
<label>Cari dalam kitab<input type="search" id="find" dir="auto" placeholder="Misalnya yaa nabii atau rindu"></label>
<output id="matches" aria-live="polite"></output>
<label>Susunan bacaan<select id="mode">{options}</select></label>
<label><input type="checkbox" id="plain"> Arab tanpa harakat</label>
<label><input type="checkbox" id="guide"> Panduan pembacaan</label>
<p>Panduan dan versi ringkas mengikuti pilihan penyunting. Sesuaikan dengan kebiasaan majelis.</p>
</details>
<details id="about"><summary>Tentang kitab</summary>
<p lang="ar" dir="rtl">{e(profile['titleArabic'])}</p>
<p class="byline">{e(book['title'])} · {e(profile['region'])}</p>
<h3>Riwayat pengarang</h3>
<p lang="ar" dir="rtl">{e(profile['authorArabic'])}</p>
<p>{e(profile['biography'])}</p>
<h3>Sejarah kitab</h3><p>{e(profile['history'])}</p>
<h3>Menelusuri bacaan</h3><p>{e(profile['readingGuide'])}</p>
</details>
<nav><select aria-label="Pilih bacaan" onchange="location.hash=this.value">"""]
    for i,s in enumerate(sections,1):
        parts.append(f'<option value="{s["id"]}">{i:02} · {e(s["title"].split(" (sisipan")[0])}</option>')
    parts.append("""</select><div><button aria-pressed=true onclick="togglePart(this,'noLatin')">Latin</button>""")
    parts.append("""<button aria-pressed=true onclick="togglePart(this,'noArti')">Arti</button>""")
    parts.append("""<button onclick="resizeAr(-3)" aria-label="Perkecil Arab">A−</button><button onclick="resizeAr(3)" aria-label="Perbesar Arab">A+</button></div>""")
    parts.append(f'<progress value=1 max={total}></progress></nav>')
    for i,s in enumerate(sections,1):
        included=" ".join(name for name,items in plans.items() if any(x['id']==s['id'] for x in items))
        parts.append(f'<section data-modes="{included}" id="{s["id"]}"><b>BACAAN {i:02} / {total}</b><h2>{e(s["title"])}</h2>')
        if s.get("title_arabic"):
            parts.append(f'<p lang=ar dir=rtl>{e(s["title_arabic"])}</p>')
        translations = s["idTranslation"]
        if translations is not None and len(translations)!=len(s["bait"]):
            raise ValueError(s["id"])
        for j,(ar,latin) in enumerate(zip(s["bait"],s["latin"],strict=True)):
            cue=plans['full'][i-1]['cues'][j]
            hint={'leader':'Pemimpin','heading':'Judul','congregation':'Jamaah'}[cue['recitation']]
            if cue['standing']:hint+=' · Berdiri'
            if cue['repeat']>1:hint+=f" · {cue['repeat']} kali"
            if 'repeatPhrase' in cue:hint+=f" · Ulangi bagian bertanda × sebanyak {cue['repeatPhrase']['count']} kali"
            parts.append(f'<article><span class="cue">{hint}</span><p lang=ar dir=rtl>{e(ar)}</p><p class=latin>{e(latin or "")}</p>')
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
    # Preserve authored spaces before line breaks without trailing whitespace in markup.
    import re
    html=re.sub(r" +(?=\n)", lambda m: "&#32;"*len(m[0]), "\n".join(parts))
    path.write_text(html,encoding="utf8")

root = Path("reader")
books = json.loads(Path("data/books.json").read_text())
for book in books:
    folder = (root / ROUTES[book["id"]]).parent
    links = " ".join(
        f'<a href="{Path(os.path.relpath(root / ROUTES[x["id"]], folder)).as_posix()}">{e(x["title"])}</a>'
        for x in books if x != book
    )
    render(book, root, links)
