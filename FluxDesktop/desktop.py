from pathlib import Path
import asyncio, sys, os, subprocess, time, secrets, datetime, ctypes
from aiohttp import web, WSMsgType
import imageio_ffmpeg

home=Path(__file__).resolve().parent
shared=home.parent/'AR'
sys.path.insert(0,str(shared))
from meeting import bridge
test='--test' in sys.argv
folder=home/'test-captures' if test else Path.home()/'Pictures'/'Flux Camera'
folder.mkdir(parents=True,exist_ok=True)
port=8779 if test else 8780
host=f'127.0.0.1:{port}'
url='http://'+host
last=time.monotonic()
clients=0
def new(ext):
    return folder/('Flux-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'-'+secrets.token_hex(3)+ext)
async def finish(path):
    target=path.with_suffix('.mp4')
    proc=await asyncio.create_subprocess_exec(imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-loglevel','error','-i',str(path),'-an','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(target),creationflags=subprocess.CREATE_NO_WINDOW)
    if await proc.wait()==0:
        path.unlink()
        return target
    return path
async def session(request):
    global clients,last
    if request.host!=host or request.headers.get('Origin')!=url:raise web.HTTPForbidden()
    ws=web.WebSocketResponse(heartbeat=10,max_msg_size=16000000)
    await ws.prepare(request)
    clients+=1
    video=None
    try:
        async for m in ws:
            if m.type==WSMsgType.TEXT:
                if m.data=='folder' and not test:os.startfile(folder)
                if m.data=='record' and not video:
                    video=new('.webm').open('xb')
                if m.data=='finish' and video:
                    video.close()
                    path=Path(video.name)
                    video=None
                    saved=await finish(path)
                    await ws.send_str('Saved '+saved.name)
            elif m.type==WSMsgType.BINARY:
                if m.data.startswith(b'\xff\xd8'):
                    path=new('.jpg')
                    path.write_bytes(m.data)
                    await ws.send_str('Saved '+path.name)
                elif video:
                    video.write(m.data)
                    video.flush()
    except Exception:
        if not ws.closed:await ws.send_str('Save failed. Check available disk space.')
    finally:
        if video:
            video.close()
            if Path(video.name).stat().st_size:await finish(Path(video.name))
        clients-=1
        last=time.monotonic()
    return ws
async def usb(request):
    if request.host!=host or request.headers.get('Origin')!=url:raise web.HTTPForbidden()
    ws=web.WebSocketResponse(heartbeat=6,max_msg_size=64)
    await ws.prepare(request)
    proc=None
    try:
        if (await ws.receive_str(timeout=4))!='start':return ws
        proc=await asyncio.create_subprocess_exec(
            imageio_ffmpeg.get_ffmpeg_exe(),'-nostdin','-loglevel','error',
            '-f','dshow','-rtbufsize','48M','-i','video=USB Camera','-an',
            '-vf','scale=1280:720','-c:v','mjpeg','-q:v','5','-f','image2pipe','pipe:1',
            stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL,
            limit=2000000,creationflags=subprocess.CREATE_NO_WINDOW)
        while not ws.closed:
            frame=await asyncio.wait_for(proc.stdout.readuntil(b'\xff\xd9'),8)
            await ws.send_bytes(frame)
            if await ws.receive_str(timeout=5)!='next':break
    except (asyncio.IncompleteReadError,asyncio.LimitOverrunError,TimeoutError,TypeError,ConnectionError,RuntimeError):
        pass
    finally:
        if proc and proc.returncode is None:
            proc.kill()
            await proc.communicate()
        await ws.close()
    return ws
async def index(req):return web.FileResponse(home/'app'/'index.html',headers={'X-Frame-Options':'DENY','Cache-Control':'no-store'})
def launch():
    target=url+('/?calls=1' if '--calls' in sys.argv else '/')
    chrome=Path(os.environ['ProgramFiles'])/'Google/Chrome/Application/chrome.exe'
    if not chrome.exists():
        import webbrowser
        webbrowser.open_new(target)
        return
    subprocess.Popen([str(chrome),'--app='+target,'--window-size=1280,820'])
async def main():
    app=web.Application()
    app.router.add_get('/capture',session)
    app.router.add_get('/usb',usb)
    app.router.add_get('/',index)
    app.router.add_get('/output',bridge)
    app.router.add_get('/index.html',index)
    async def desktop_asset(req):
        return web.FileResponse(home/'app'/req.match_info['name'],headers={'Cache-Control':'no-store'})
    app.router.add_get(r'/{name:main\.js|style\.css|input\.mjs|capture\.mjs}',desktop_asset)
    app.router.add_static('/',shared)
    runner=web.AppRunner(app)
    await runner.setup()
    try:await web.TCPSite(runner,'127.0.0.1',port).start()
    except OSError:
        if test:raise
        from urllib.request import urlopen
        if b'Flux Desktop' in urlopen(url,timeout=2).read(500):launch()
        else:raise
        return
    if not test:launch()
    while clients or time.monotonic()-last<45:await asyncio.sleep(3)
    await runner.cleanup()
try:asyncio.run(main())
except Exception as error:
    if test:raise
    ctypes.windll.user32.MessageBoxW(0,str(error),'Flux Camera',16)
