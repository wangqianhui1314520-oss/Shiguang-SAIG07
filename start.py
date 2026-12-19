"""#07 拾光：静态离线前端 + 本机复核记录 API（SQLite local/reviews.db）。
图片像素只在浏览器内处理，不上传服务器；后端只保存人工勾选的复核时间线（点位、时间、外观分）。"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer
from urllib.parse import urlsplit
import datetime, json, os, sqlite3, sys, webbrowser

ROOT = Path(__file__).resolve().parent
PORT = int(os.environ.get('S07_PORT', '19007'))
HOSTS = {'127.0.0.1:' + str(PORT), 'localhost:' + str(PORT)}
DB = ROOT / 'local' / 'reviews.db'


def _db():
    DB.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(str(DB), timeout=5)
    c.execute('CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY AUTOINCREMENT, saved_at TEXT, ref TEXT, total INTEGER, payload TEXT)')
    return c


def save_review(body):
    if not isinstance(body, dict): raise ValueError('bad body')
    items = body.get('items') or []
    if not isinstance(items, list) or len(items) > 80: raise ValueError('bad items')
    clean = []
    for i in items[:80]:
        if not isinstance(i, dict): raise ValueError('bad item')
        clean.append({'cam': str(i.get('cam'))[:2], 'time': str(i.get('time'))[:8],
                      'score': round(float(i.get('score') or 0), 4), 'name': str(i.get('name') or '')[:120]})
    ref = str(body.get('ref') or '')[:80]
    now = datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    with _db() as c:
        c.execute('INSERT INTO reviews(saved_at, ref, total, payload) VALUES(?,?,?,?)',
                  (now, ref, len(clean), json.dumps(clean, ensure_ascii=False)))
        count = c.execute('SELECT count(*) FROM reviews').fetchone()[0]
    return {'ok': True, 'total': count, 'saved_at': now, 'count': len(clean)}


def list_reviews():
    with _db() as c:
        count = c.execute('SELECT count(*) FROM reviews').fetchone()[0]
        rows = c.execute('SELECT id, saved_at, ref, total FROM reviews ORDER BY id DESC LIMIT 10').fetchall()
    return {'total': count, 'recent': [{'id': r[0], 'saved_at': r[1], 'ref': r[2], 'count': r[3]} for r in rows]}


class Site(BaseHTTPRequestHandler):
    def log_request(self, *args, **kwargs):
        pass

    def _send(self, code, data, mime):
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy', "default-src 'self'; frame-ancestors 'self' http://127.0.0.1:19000; img-src 'self' data: blob:; connect-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(data)

    def _json(self, obj, code=200):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode('utf-8'), 'application/json; charset=utf-8')

    def _ok_host(self):
        return self.headers.get('Host') in HOSTS

    def do_GET(self):
        if not self._ok_host(): return self.send_error(403)
        p = urlsplit(self.path).path
        if p == '/api/reviews':
            try: return self._json(list_reviews())
            except Exception: return self._json({'error': '复核数据库不可用'}, 503)
        if p == '/': p = '/index.html'
        files = {'/index.html': 'text/html', '/style.css': 'text/css', '/app.js': 'text/javascript',
                 '/visual.js': 'text/javascript', '/samples.js': 'text/javascript', '/theme.js': 'text/javascript'}
        if p not in files: return self.send_error(404)
        data = (ROOT / p[1:]).read_bytes()
        self._send(200, data, files[p] + '; charset=utf-8')

    def do_POST(self):
        if not self._ok_host() or self.headers.get('Origin') != 'http://' + self.headers.get('Host', ''):
            return self._json({'error': '仅接受本机页面请求'}, 403)
        if urlsplit(self.path).path != '/api/reviews':
            return self._json({'error': 'not found'}, 404)
        try:
            size = int(self.headers.get('Content-Length', '-1'))
        except ValueError:
            size = -1
        if not 0 < size <= 131072:
            return self._json({'error': '请求过大'}, 413)
        try:
            body = json.loads(self.rfile.read(size).decode('utf-8'))
            return self._json(save_review(body))
        except ValueError as e:
            return self._json({'error': str(e)[:80]}, 400)
        except Exception:
            return self._json({'error': '复核数据库不可用'}, 503)


if __name__ == '__main__':
    url = 'http://127.0.0.1:%d/' % PORT
    with ThreadingHTTPServer(('127.0.0.1', PORT), Site) as server:
        print('07 ·', url, flush=True)
        if '--no-browser' not in sys.argv: Timer(.4, webbrowser.open, args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass