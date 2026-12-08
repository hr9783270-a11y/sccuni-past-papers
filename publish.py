import json,re,subprocess,html,os,tempfile,shutil
from pathlib import Path
from collections import defaultdict
from urllib.parse import urlsplit
import pymupdf as pdf
from lxml import html as dom
def select(el,cls):
    return el.xpath('.//*[contains(concat(" ",normalize-space(@class)," "),$cls)]',cls=" "+cls+" ")
def markup(el):
    return dom.tostring(el,encoding="unicode")
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
def read(name,default):
    return json.loads(Path(name).read_text('utf8')) if Path(name).exists() else default
def save(path,data):
    p=Path(path)
    tmp=p.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2),'utf8')
    tmp.replace(p)
def slug(s):
    return re.sub('[^a-z0-9]+','-',str(s).lower()).strip('-')
def key(p):
    return '-'.join(map(slug,[p['boardId'],p['classKey'],p['subject'],p['year'],p.get('session','annual')]))
def esc(s):
    return html.escape(str(s),quote=True)
def safe(data):
    if isinstance(data,str): return esc(data)
    if isinstance(data,list): return [safe(x) for x in data]
    if isinstance(data,dict): return {k:safe(v) for k,v in data.items()}
    return data
def title(p):
    return f"{p['boardName']} {p['classKey']} Class {p['subject']} Past Paper {p['year']}"
def makepdf(groups,path):
    writer=pdf.DocumentWriter(str(path))
    for group in groups:
        for section in select(group,'paper-page'):
            story=pdf.Story(markup(section),user_css="""@font-face{font-family:Urdu;src:url(NotoNaskhArabic-Regular.ttf)}body{font:10pt serif} [lang=ur],.u{font-family:Urdu;direction:rtl}.pair,.q-row{margin:3pt 0}.q-num,.q-marks{font-weight:bold}td{border:0.5pt solid #999;padding:3pt}table{border-collapse:collapse}""",archive=pdf.Archive(str(ROOT)))
            more=True
            while more:
                device=writer.begin_page(pdf.paper_rect('a4'))
                more,_=story.place(pdf.Rect(33,52,562,805))
                story.draw(device)
                writer.end_page()
    writer.close()
    doc=pdf.open(path)
    page_title=select(groups[0],'paper-ident')[0].text_content()
    for page in doc:
        page.insert_text((34,28),page_title,fontsize=10)
        page.insert_text((160,440),'SCCUNI',fontsize=70,color=(.93,.94,.94),overlay=False)
    doc.set_metadata({'title':page_title,'author':'Sccuni'})
    doc.save(str(path)+'.tmp',deflate=True,garbage=4)
    doc.close()
    Path(str(path)+'.tmp').replace(path)
def publish(records,settings,edits):
    buckets=defaultdict(list)
    for p in records: buckets[key(p)].append(p)
    base=settings.get('base','').strip().rstrip('/')
    if base and (urlsplit(base).scheme not in ('http','https') or not urlsplit(base).netloc): raise ValueError('Enter a full site URL.')
    template=Path('template.html').read_text()
    with tempfile.TemporaryDirectory(dir=ROOT) as folder:
        out=Path(folder)
        directory={}
        for k,ps in buckets.items():
            p=ps[0]
            directory.setdefault(p['boardName'],{}).setdefault(p['classKey'],{}).setdefault(p['subject'],[]).append((p['year'],k))
        listing=''.join('<details name="boards"><summary>'+esc(board)+'</summary>'+''.join('<details name="classes"><summary>'+esc(grade)+' class</summary>'+''.join('<details name="subjects"><summary>'+esc(subject)+'</summary>'+''.join(f'<a href="{k}.html">{year}</a>' for year,k in sorted(years,reverse=True))+'</details>' for subject,years in subjects.items())+'</details>' for grade,subjects in classes.items())+'</details>' for board,classes in directory.items())
        out.joinpath('index.html').write_text('<meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Sccuni past papers</title><style>body{font:18px/1.8 system-ui;max-width:850px;margin:5vh auto;padding:20px;color:#263d38}details{padding:8px 18px;border-left:2px solid #adcbbd}summary{cursor:pointer}a{display:inline-block;padding:6px;color:#235849}</style><h1>Sccuni past papers</h1>'+listing,'utf8')
        for k,ps in buckets.items():
            ps.sort(key=lambda p:p.get('group',''))
            p=ps[0]; e=edits.get(k,{})
            name=title(p)
            desc=e.get('description') or f"Read the {name}, browse the objective and written questions, and download the exam as a PDF."
            rendered=subprocess.check_output(['node','render.js'],input=json.dumps(safe(ps)).encode()).decode()
            body=dom.fragment_fromstring(rendered,create_parent="div")
            for cls in ("breadcrumb","w3-pager-bar"):
                for tag in select(body,cls): tag.drop_tree()
            for ctl in body.xpath('.//button[@data-zoom]'):
                ctl.getparent().getparent().drop_tree() if ctl.getparent().getparent().getparent() is not None else None
            btn=select(body,"btn-download-pdf")[0]
            btn.clear();btn.tag='a';btn.set('class','btn-download-pdf');btn.set('href',k+'.pdf');btn.set('download',k+'.pdf');btn.text='Download PDF'
            body.xpath('.//h1')[0].text=e.get('heading') or name
            groups=select(body,'paper-group')
            for g in groups:
                for section in select(g,'paper-page'):
                    ident=dom.Element('div',{'class':'paper-ident'});ident.text=name
                    section.insert(0,ident)
            makepdf(groups,out/(k+'.pdf'))
            peers=sorted(directory[p['boardName']][p['classKey']][p['subject']],reverse=True)
            idx=peers.index((p['year'],k))
            pager='<nav class="w3-pager-bar">'+''.join(f'<a class="w3-pager-btn" href="{peers[j][1]}.html">{label}</a>' if 0<=j<len(peers) else '<span></span>' for j,label in [(idx-1,'Previous'),(idx+1,'Next')])+'</nav>'
            groups[0].addprevious(dom.fragment_fromstring(pager))
            content=f'<section><h2>About this paper</h2><p>{esc(e.get("intro") or desc)}</p></section>'
            for section in settings.get('sections',[]):
                content+=f'<section><h2>{esc(section["heading"])}</h2><p>{esc(section["body"])}</p>'
                if section.get('url') and urlsplit(section['url']).scheme in ('http','https'): content+=f'<a href="{esc(section["url"])}">{esc(section.get("label") or "Learn more")}</a>'
                content+='</section>'
            canonical=f'<link rel="canonical" href="{esc(base)}/{k}.html">' if base else ''
            css=template.split('<style>',1)[1].split('</style>',1)[0]
            css+=' main{max-width:1260px;margin:auto;padding:20px;min-width:0}.paper-ident{font:700 20px system-ui;color:#274b42;margin:12px 0}.paper-page{position:relative;isolation:isolate}.paper-page:before{content:"SCCUNI";position:absolute;inset:40% 0 auto;text-align:center;font:700 112px system-ui;color:rgba(66,97,85,.065);pointer-events:none;z-index:-1} main>section:last-child{margin:2rem 0} .paper-viewport{max-width:100%}'
            page=f'<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>{esc(e.get("title") or name+" | Sccuni")}</title><meta name="description" content="{esc(desc)}">{canonical}<style>{css}</style><main><a href="index.html">Sccuni / Browse past papers</a>{markup(body)}{pager}{content}</main><script>function fit(){{document.querySelectorAll(".exam-paper-sheet").forEach(s=>s.style.setProperty("--paper-zoom",Math.min(1,s.parentElement.clientWidth/1240)))}}fit();onresize=fit;document.onclick=e=>{{if(e.target.dataset.view){{document.querySelectorAll(".objective-section,.subjective-section").forEach(s=>s.style.display=e.target.dataset.view==="all"||s.classList.contains(e.target.dataset.view+"-section")?"":"none");document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b===e.target))}}}}</script></html>'
            (out/(k+'.html')).write_text(page,'utf8')
        if base:(out/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{esc(base)}/{k}.html</loc></url>' for k in buckets)+'</urlset>')
        Path('public').mkdir(exist_ok=True)
        for f in out.iterdir():os.replace(f,Path('public')/f.name)
if __name__=='__main__':publish(read('papers.json',[]),read('settings.json',{}),read('edits.json',{}))
