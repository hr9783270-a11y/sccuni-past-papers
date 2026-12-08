from http.server import BaseHTTPRequestHandler,HTTPServer
from urllib.parse import unquote
from publish import ROOT,Path,read,save,key,title,publish,json
class Dashboard(BaseHTTPRequestHandler):
    def reply(self,data,mime='application/json',status=200):
        data=data if isinstance(data,bytes) else json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def do_GET(self):
        if self.path=='/data':
            return self.reply(dict(papers=read('papers.json',[]),settings=read('settings.json',{}),edits=read('edits.json',{})))
        if self.path=='/':return self.reply(Path('admin.html').read_bytes(),'text/html; charset=utf-8')
        name=unquote(self.path.removeprefix('/public/'))
        if self.path.startswith('/public/') and name==Path(name).name and (Path('public')/name).is_file():
            return self.reply((Path('public')/name).read_bytes(),'application/pdf' if name.endswith('.pdf') else 'text/html; charset=utf-8')
        self.reply({},status=404)
    def do_POST(self):
        try:
            if self.path!='/publish' or self.headers.get('Origin')!='http://127.0.0.1:8765':return self.reply({},status=403)
            size=int(self.headers['Content-Length'])
            if size>100_000_000:raise ValueError('Upload a smaller batch.')
            d=json.loads(self.rfile.read(size))
            if len({p['id'] for p in d['papers']})!=len(d['papers']):raise ValueError('Paper IDs must be unique.')
            publish(d['papers'],d['settings'],d['edits'])
            for field in ('papers','settings','edits'):save(field+'.json',d[field])
            self.reply({'ok':True})
        except Exception as e:self.reply({'error':str(e)},status=400)
if __name__=='__main__':
    import webbrowser
    print('Sccuni Studio: http://127.0.0.1:8765',flush=True)
    webbrowser.open('http://127.0.0.1:8765')
    HTTPServer(('127.0.0.1',8765),Dashboard).serve_forever()
