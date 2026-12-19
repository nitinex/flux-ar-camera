"""Rebuild the local MP4 effects from their procedural renderers."""
from pathlib import Path
import os
import subprocess as sp
import tempfile
import imageio_ffmpeg

root = Path(__file__).resolve().parent
compiler = Path(os.environ["WINDIR"]) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
clips = [
    ("Chakra", "VFX", 78, 180, 510, 640, []),
    ("Rasenshuriken", "VFX", 174, 402, 1080, 864, []),
    ("Red", "Powers", 261, 412, 1000, 640, ["0"]),
    ("Blue", "Powers", 261, 412, 1000, 640, ["1"]),
    ("Hollow-Purple", "Powers", 261, 412, 1000, 640, ["2"]),
]
with tempfile.TemporaryDirectory(dir=root) as tmp:
    for source in ("VFX", "Powers"):
        sp.run([compiler, "/nologo", "/optimize+", root / (source + ".cs")],
               cwd=tmp, check=True)
    for name, source, start, end, crop, size, args in clips:
        print(name, flush=True)
        target = Path(tmp) / (name + ".mp4")
        command = [Path(tmp) / (source + ".exe"), str(start), str(end), *args]
        with sp.Popen(command, stdout=sp.PIPE) as proc:
            sp.run([imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error",
                    "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1080",
                    "-framerate", "60", "-i", "-", "-vf",
                    f"crop={crop}:{crop},scale={size}:{size},format=yuv420p",
                    "-c:v", "libx264", "-crf", "14", "-g", "30",
                    "-force_key_frames", "2.10", "-movflags", "+faststart", target],
                   stdin=proc.stdout, check=True)
            if proc.wait():
                raise RuntimeError(f"{source} failed")
        target.replace(root.parent / "AR" / target.name)
