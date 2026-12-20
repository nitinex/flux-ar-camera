# Flux application

Follow the [setup instructions](../README.md) before starting the local server.

- camera.py serves the preview.
- tracker.js runs MediaPipe in a worker.
- director.mjs tracks gestures, hand ownership and fusion.
- main.js draws the effects and manages the webcam.
- shots.mjs animates Blue and Red launches.
- shield.mjs draws the rotating Mystic Shields and ember trails.
- meeting.mjs and meeting.py send composited frames to OBS Virtual Camera.

Run node test.mjs from this folder to test the gesture state machine.
