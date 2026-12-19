from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os,webbrowser,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
class Local(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript','.wasm':'application/wasm','.js':'text/javascript','.mp4':'video/mp4'}
    def end_headers(self):
        if self.path.split('?')[0].endswith(('/', '.html', '.css', '.js', '.mjs')):
            self.send_header("Cache-Control","no-store")
        self.send_header("Permissions-Policy","camera=(self), microphone=()")
        self.send_header("Cross-Origin-Resource-Policy","same-origin")
        super().end_headers()
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0 if len(sys.argv)==1 else int(sys.argv[1])),Local)
url='http://127.0.0.1:%d/'%server.server_port
print('Flux camera  '+url+'   |   Close this window to exit.',flush=True)
if len(sys.argv)==1:webbrowser.open(url)
server.serve_forever()
