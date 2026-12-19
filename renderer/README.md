# Rebuild the effects

The app already includes the five square 60 fps clips. To regenerate them on Windows, install Python, imageio-ffmpeg and the .NET Framework 4.x C# compiler.

    python -m pip install imageio-ffmpeg
    python renderer/render.py

This overwrites the five clips in AR. VFX.cs draws the cyan sphere and spinning blades. Powers.cs draws the other three effects. Each program writes 1080 by 1080 RGB frames to standard output. The Python script selects the frame ranges and encodes H.264 video.
