# Flux AR Camera

Control six effects with your hands in a live webcam view. Carry an orb on a fingertip, combine two orbs, or aim at the lens to fire. Optional Windows meeting mode sends video to OBS Virtual Camera without controls or tracking lines.

![Rasenshuriken in the camera-free preview](docs/preview.png)

## Quick start

Install Python 3.10 or newer and Node.js 20 or newer with npm. Use Chrome or Edge.

```sh
git clone https://github.com/nitinex/flux-ar-camera.git
cd flux-ar-camera
python setup_flux.py
python AR/camera.py
```

Setup downloads the pinned MediaPipe package and verifies the hand model checksum. The Python server opens a local page. Try the preview buttons without a webcam, or click **Start camera** and allow camera access. On Windows, you can also run **AR/Start Camera.cmd** after setup.

## Gestures

| Effect | How to use it |
| --- | --- |
| Rasengan | Spread all five fingers. Move your hand away from the camera to enlarge the sphere. |
| Rasenshuriken | Tuck your thumb across your palm while keeping four fingers straight. Open it again to return to Rasengan. |
| Lapse Blue | Raise your index and middle fingers on the left of the mirrored view. |
| Reversal Red | Make the same V sign on the right. |
| Hollow Purple | Start with both V signs apart. Bring the tips together, then move one hand away while keeping the other still. |
| Mystic Shield | Face your palm toward the camera. Extend your index and little finger, curling the other two fingers. Use one or both hands. Close your fist to dismiss. |

Carry Blue, Red or Purple on your index finger. Point your index or both fingers directly at the lens to launch. Raise the V again after impact to reload. Move both hands out of view to cancel Purple.

![Blue implosion and Red shockwaves](docs/effects.png)

Click **Mystic Shield** before starting the camera to preview the twin rotating shields.

![Two golden shields with concentric inscriptions and sparks](docs/shields.png)

## Flux Camera for Windows

After the first launch, run `powershell -File .\FluxDesktop\shortcut.ps1 -Calls` from the project folder to create a **Flux Desktop** shortcut with a custom icon and no console window. Omit `-Calls` for local preview mode.

After quick start, install [uv](https://docs.astral.sh/uv/) and launch **Flux Camera.cmd**. Choose **USB Camera** for a DirectShow device named USB Camera. For other webcams, choose **Chrome camera** and grant permission. Close other previews using the same webcam.

For calls install [OBS Studio](https://obsproject.com/) with its virtual camera. Leave OBS Studio's own output off. Check **OBS Virtual Camera for WhatsApp Web & Meet**, then click **Start camera**. Run `"Flux Camera.cmd" --calls` to preselect this checkbox. The **WhatsApp Web** link appears after OBS accepts a frame. Open it, link your account if needed and choose **OBS Virtual Camera** in the call camera selector or browser camera settings. Calling and device availability depend on your account and browser. Keep Flux visible. Do not open a second Flux meeting window.

**Photo** saves a mirrored JPEG. **Record** saves silent video (MP4, with WebM fallback). Files stay in Pictures / Flux Camera. Stop recording and wait for the saved filename before closing. **Stop camera** also stops virtual output.

## Windows meeting mode

1. Complete quick start. Install [OBS Studio](https://obsproject.com/) with its virtual camera and [uv](https://docs.astral.sh/uv/).
2. Close the normal camera preview. Run **Flux Meetings.cmd** from the repository root. On first run it creates a Python 3.12 environment and installs the bridge dependencies.
3. Click **Start meeting camera** and wait for **OBS Virtual Camera**. Keep the window visible. Leave OBS Studio's own virtual output off.
4. In Google Meet, open **Settings → Video** and select **OBS Virtual Camera**. Other apps must support that device. WhatsApp Desktop may omit it.

The bridge targets 1280 × 720 at 30 fps. Actual performance depends on the browser and hardware.

## Privacy

Tracking runs locally in a browser worker. Normal mode keeps frames in the browser. Meeting mode sends composited video over a loopback WebSocket to a local Python process. Apps using the virtual camera can receive that video. Desktop capture saves only on request. Flux does not request microphone access. Click **Stop camera** to release the webcam.

## Development

Run `node AR/test.mjs` to test tracking and gestures with synthetic landmarks. The [renderer](renderer/README.md) regenerates the included effect clips.

## License

[MIT](LICENSE) covers the original project code and effect renders. Dependencies and external models retain their own terms. [MediaPipe](https://github.com/google-ai-edge/mediapipe) is Apache-2.0 licensed. The [Hand Landmarker model](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) is downloaded separately. This independent fan project has no affiliation with the referenced franchises.
