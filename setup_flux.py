"""Install the pinned browser dependencies and verify the MediaPipe model."""
import hashlib
from pathlib import Path
import shutil
import subprocess
from urllib.request import urlopen

app = Path(__file__).resolve().parent / 'AR'
model = app / 'hand_landmarker.task'
digest = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
url = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
npm = shutil.which('npm')
if not npm:
    raise SystemExit('Install Node.js with npm, then retry.')
subprocess.run([npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund'], cwd=app, check=True)
if not model.exists() or hashlib.sha256(model.read_bytes()).hexdigest() != digest:
    with urlopen(url, timeout=90) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit('Unexpected hand model checksum. Download discarded.')
    model.write_bytes(data)
print('Ready. Run python AR/camera.py')
