# Horizontal Memory

A full-screen visual diary: one photograph, one date, a few words, travelled from January to December through a custom WebGL transition.

**Live:** https://horizontal-memory.vercel.app

![Desktop view: a camera operator silhouetted against coloured projector beams](docs/screenshot-desktop.jpg)

<p align="center">
  <img src="docs/screenshot-mobile.jpg" alt="Two phone views of the diary" width="420">
</p>

The interface is in French.

## Features

- **Scrubbed WebGL transition** (three.js, react-three-fiber, hand-written GLSL): a wavy edge of light with chromatic split that follows the exact speed of the gesture.
- **Your own memories**: pick or drop a photo, add a date and a few words. It is resized in the browser and stored in IndexedDB. Nothing is uploaded.
- **Hand navigation** (optional): point your index finger at the camera and move it up or down. MediaPipe runs entirely in the browser.
- **Installable PWA** with a hand-written service worker; works offline after the first visit.
- **Accessibility**: keyboard control, button alternatives to every gesture, screen-reader announcements, focus-managed dialogs, reduced-motion support and a no-WebGL fallback. Targets WCAG 2.2 AA; not externally audited.
- **Privacy (GDPR, Belgian law)**: no cookies, no analytics, no third-party requests. Fonts and the MediaPipe model are self-hosted, behind a strict Content Security Policy.

## Stack

React 19 · Vite 8 · Tailwind CSS 4 · three.js · MediaPipe Tasks Vision

## Getting started

Requires Node.js 20.19 or later.

```bash
npm install
npm run dev       # development server
npm test          # gesture logic tests (no camera needed)
npm run build     # production build in dist/
npm run preview   # serve the build (the service worker only runs in production)
npm run format    # Prettier
```

## Project structure

```
src/
  App.jsx                hash routing and the main screen
  components/            WebGL reel, loader, dialogs, time axis, legal page
  gesture.js             "pointing finger" detection and MediaPipe setup
  useHandControl.js      camera lifecycle
  storage.js             IndexedDB and photo preparation
  hooks.js               reduced motion, routing, WebGL support, dialogs
  site.config.js         identity, host and public URL
  data.js                demo memories
public/                  demo photos, icons, manifest, service worker, MediaPipe model
scripts/                 build helpers and tests
```

Deployed on Vercel; security headers live in [`vercel.json`](vercel.json).

## Where memories are kept

Added memories live in one browser on one device. They survive reloads, but are lost if the site's data is cleared. There is no sync or backup.

## Credits and licences

- Code: [MIT](LICENSE)
- Demo photographs: [Unsplash](https://unsplash.com/license), property of their authors
- Typeface: [Archivo](https://fonts.google.com/specimen/Archivo), SIL Open Font License 1.1
- Hand Landmarker model and runtime: [MediaPipe](https://ai.google.dev/edge/mediapipe), Apache 2.0
- WebGL error boundary adapted from [Componentry](https://componentry.dev)
