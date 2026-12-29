"""Ban thu luong duyet bao -> Sapo (30/12/2026). KHONG goi Supabase / Sapo that: Postgres chay trong trinh duyet, Sapo gia.
Dung: python tools/thu-nhap-sapo/serve.py -> mo http://localhost:8879 -> console: nap /kiem.js roi `await kiemTra()`; phai ra toan "OK".
Doc thang file that trong repo (sokho-luong-moi/, supabase/functions/nhap-sapo/) nen sua xong la thu duoc ngay."""
import http.server, os
T = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(T)); W = os.path.join(R, 'sokho-luong-moi')
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p):
        p = os.path.basename(p.split('?')[0])
        if p == 'nhap-sapo.ts': return os.path.join(R, 'supabase', 'functions', 'nhap-sapo', 'index.ts')
        a = os.path.join(T, p); return a if os.path.isfile(a) else os.path.join(W, p)
    def do_GET(self):
        if self.path.split('?')[0] not in ('/', '/index.html'): return super().do_GET()
        t = open(os.path.join(W, 'index.html'), encoding='utf-8').read().replace('<head>', '<head><script src="/gia-lap.js"></script>', 1).encode()
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers(); self.wfile.write(t)
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
H.extensions_map.update({'.js': 'text/javascript', '.ts': 'text/plain; charset=utf-8', '.sql': 'text/plain; charset=utf-8'})
if __name__ == '__main__': http.server.ThreadingHTTPServer(('127.0.0.1', 8879), H).serve_forever()
