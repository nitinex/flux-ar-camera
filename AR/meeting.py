import asyncio,io,sys,webbrowser
from pathlib import Path
import numpy as np
from PIL import Image
import pyvirtualcam
from aiohttp import web,WSMsgType
root=Path(__file__).resolve().parent
port=8776
host=f'127.0.0.1:{port}'
active=False
async def bridge(req):
    global active
    host=f"127.0.0.1:{req.transport.get_extra_info('sockname')[1]}"
    if req.headers.get('Origin')!='http://'+host or req.host!=host: raise web.HTTPForbidden()
    ws=web.WebSocketResponse(max_msg_size=2000000,heartbeat=8)
    await ws.prepare(req)
    if active:
        await ws.send_str('Close the other Flux meeting window first.')
        return ws
    active=True
    try:
        with pyvirtualcam.Camera(width=1280,height=720,fps=30,backend='obs') as camera:
            await ws.send_str('ready')
            async for msg in ws:
                if msg.type!=WSMsgType.BINARY: break
                with Image.open(io.BytesIO(msg.data)) as frame:
                    if frame.size!=(1280,720): break
                    camera.send(np.asarray(frame.convert('RGB')))
                await ws.send_str('ok')
    except Exception as exc:
        print(exc,flush=True)
        if not ws.closed: await ws.send_str('Check OBS Virtual Camera installation. Stop any other virtual camera output.')
    finally:
        active=False
    return ws
async def index(req): return web.FileResponse(root/'index.html')
app=web.Application()
app.router.add_get('/output',bridge)
app.router.add_get('/',index)
app.router.add_static('/',root)
def ready(line):
    print(line,flush=True)
    if '--open' in sys.argv: webbrowser.open_new(f'http://{host}/?meeting=1')
if __name__=='__main__':
    if '--open' in sys.argv:
        from urllib.request import urlopen
        try:
            with urlopen('http://'+host+'/meeting.mjs',timeout=1) as response:
                if b'export function meetingOutput' in response.read(100):
                    webbrowser.open_new('http://'+host+'/?meeting=1')
                    sys.exit(0)
        except OSError:
            pass
    web.run_app(app,host='127.0.0.1',port=port,print=ready)
