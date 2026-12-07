# Network Pulse

Arabic interactive 3D network teaching model based on the accompanying UDP network-service evaluation. All devices and links are an illustrative proposed topology; animated packets are a simulation, not telemetry.

## Live demo

[Open Network Pulse 3D](https://iraqrahomi.github.io/network-pulse-3d/dist/)

## Features

- Perspective projection of world-space meshes, depth sorting, mouse and touch orbit, pinch and wheel zoom.
- Click models or labels to inspect devices and supported protocol/port examples.
- Six service paths: DNS, voice, conferencing, training, web and email.
- Simulated UDP, TCP and QUIC traffic with playback controls.
- Truncated DNS response followed by a TCP retry; optional HTTP/3 visualisation.
- Responsive layout, a keyboard-accessible device directory and reduced-motion support.

## Run

No package installation, build, external assets or API keys are required. To run locally with Python 3, open a terminal in the repository root and start a local-only server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/dist/> in your browser. Stop the server with `Ctrl+C`.

For static hosting, publish the contents of `dist/`. The site does not probe, scan or connect to any network devices.

## Explore the model

1. Select a service to highlight its route through the network.
2. Click a device model or label to inspect its role and protocol examples; the device directory provides a keyboard-accessible alternative.
3. Drag to orbit and use the wheel or pinch gesture to zoom. Use reset to restore the initial view.
4. Pause playback to inspect a route, then resume to follow the simulated packets.

The animations explain protocol behaviour; they do not measure live network activity.

## Validation

JavaScript syntax checked with `node --check dist/app.js`. Browser checks covered all service filters, device selection by clicking a model, orbit dragging, zoom/reset, playback pause, DNS and HTTP/3 options, the information dialog, and a 390-pixel iframe viewport with no horizontal document overflow. Native iPhone touch and fullscreen behaviour were not tested on a physical device.
