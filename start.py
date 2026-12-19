"""#07 is a static offline workspace; user photos never go through this server."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import sys,webbrowser,os
from threading import Timer

ROOT=Path(__file__).resolve().parent
PORT=int(os.environ.get('S07_PORT','19007'))
class Site(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host') not in ('127.0.0.1:'+str(PORT),'localhost:'+str(PORT)): return self.send_error(403)
        p=self.path.split('?')[0]
        if p=='/': p='/index.html'
        files={'/index.html':'text/html','/style.css':'text/css','/app.js':'text/javascript','/visual.js':'text/javascript','/samples.js':'text/javascript'}
        if p not in files: return self.send_error(404)
        data=(ROOT/p[1:]).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type',files[p]+'; charset=utf-8')
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; frame-ancestors 'self' http://127.0.0.1:19000; img-src 'self' data: blob:; connect-src 'none'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(data)
if __name__=='__main__':
    url='http://127.0.0.1:%d/' % PORT
    with ThreadingHTTPServer(('127.0.0.1',PORT),Site) as server:
        print('07 ·',url,flush=True)
        if '--no-browser' not in sys.argv: Timer(.4,webbrowser.open,args=(url,)).start()
        server.serve_forever()
