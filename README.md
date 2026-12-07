# Network Pulse

Arabic interactive 3D network teaching model based on the accompanying UDP network-service evaluation. All devices and links are an illustrative proposed topology; animated packets are a simulation, not telemetry.

## Features

- Perspective projection of world-space meshes, depth sorting, mouse and touch orbit, pinch and wheel zoom.
- Click models or labels to inspect devices and supported protocol/port examples.
- Six service paths: DNS, voice, conferencing, training, web and email.
- Simulated UDP, TCP and QUIC traffic with playback controls.
- Truncated DNS response followed by a TCP retry; optional HTTP/3 visualisation.
- Responsive layout, a keyboard-accessible device directory and reduced-motion support.

## Run

Serve `dist/` as a static directory. No package installation, build, external assets or API keys are required. The site does not probe, scan or connect to any network devices.

## Validation

JavaScript syntax checked with `node --check dist/app.js`. Browser checks covered all service filters, device selection by clicking a model, orbit dragging, zoom/reset, playback pause, DNS and HTTP/3 options, the information dialog, and a 390-pixel iframe viewport with no horizontal document overflow. Native iPhone touch and fullscreen behaviour were not tested on a physical device.
