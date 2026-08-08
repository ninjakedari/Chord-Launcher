# Chord Launcher

A local Windows desktop app for building, saving, and playing musical chords with a visual piano and keyboard shortcuts.

## Stack

- React + TypeScript + Vite
- Electron
- Web Audio API (oscillators)

## Development

```bash
npm install
npm run dev
```

This launches the Electron window with hot reload.

## Type check

```bash
npm run typecheck
```

## Production build (Windows installer)

```bash
npm run build
```

Output goes to `release/` — an NSIS installer and unpacked app.

To build without creating an installer (faster, for testing):

```bash
npm run build:dir
```

## Usage

1. Click piano keys to play notes and build a chord (selected notes stay highlighted).
2. Use physical keys mapped on the piano (see key hints under each key).
3. Name the chord and press a shortcut key in the Shortcut field.
4. Click **Save Chord**.
5. Press the assigned shortcut key to play the saved chord instantly.

Saved chords persist in `%APPDATA%/chord-launcher/chords.json`.

## Keyboard priority

- When typing in a text field, global shortcuts are disabled.
- Saved chord shortcuts take priority over piano keys when both map to the same key.
