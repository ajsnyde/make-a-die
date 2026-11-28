# Make a Die

A lightweight, static browser prototype for designing a custom six-sided die. It has an interactive CSS 3D preview, anodized-inspired finishes, image uploads and symbol presets for each face, and locally saved designs.

## Run it

Open `index.html` in a modern browser, or serve this directory with any static file server. No build step, framework, backend, or package installation is required. The Google Fonts import is optional; system fonts are used as fallbacks.

## Privacy and storage

- Face images are read in the browser and are not uploaded.
- Saved designs use this browser's `localStorage` under `make-a-die.designs.v1`.
- Browser storage is device- and browser-specific and may be cleared by the user. Large images can exceed the browser's storage quota; use smaller images if saving fails.
- The ordering, payment, validation, and production workflow is not implemented. This prototype does not send designs to a server.

## Pages

The homepage, guide, about, FAQ, and contact placeholder are sections in `index.html`, with in-page navigation.
