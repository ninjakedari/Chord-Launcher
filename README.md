<div align="center">

<img src="docs/assets/logo.png" alt="Chord Launcher icon: a pig playing an upright piano" width="128" />

# Chord Launcher

**Build chords on a visual piano, assign them to keys, and play them instantly.**

![Version](https://img.shields.io/badge/version-1.0.0-4cc9f0)
![Platform](https://img.shields.io/badge/platform-Windows-0078D6)
![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tone.js](https://img.shields.io/badge/Tone.js-15-f4a261)

[Features](#features) · [Quick start](#quick-start) · [Usage](#usage) · [Architecture](#architecture) · [Configuration](#configuration) · [Troubleshooting](#troubleshooting)

<img src="docs/assets/play-chords.gif" alt="Holding shortcut keys 1, 3, 4, R and Q plays five saved chords and lights up their notes on the piano" width="800" />

</div>

## Overview

Chord Launcher is a Windows desktop app for collecting chords and playing them from the computer keyboard. Click notes on a four-octave piano, let the app name the chord, record a shortcut, and hold that shortcut whenever you want to hear it.

Everything runs locally. The piano samples ship with the app, and your chord library is a JSON file on your own machine.

## Features

| Feature | Details |
|---|---|
| 🎹 **Visual piano** | 49 clickable keys, C2 to C6, with selected and sounding notes highlighted |
| 🧠 **Chord detection** | Names major, minor, diminished, augmented, sus2, sus4, major 7, minor 7 and dominant 7 chords as you select notes |
| ⌨️ **Flexible shortcuts** | Single keys, several keys held together, and combinations with Ctrl, Alt and Shift |
| 🎻 **14 instruments** | A sampled acoustic piano plus 13 synthesized sounds |
| 🔍 **Searchable library** | Search, four filters, three sort orders, favorites, and pages of 24 chords |
| 💾 **Backup and restore** | Versioned JSON export, with a review step for duplicates and shortcut conflicts on import |

<img src="docs/assets/overview.png" alt="Main window while C Major 7 is playing, with its four notes highlighted on the piano" width="800" />

## Tech stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 33 |
| User interface | React 18, plain CSS |
| Language | TypeScript 5 (strict mode) |
| Audio | Tone.js 15 for the sampled piano, Web Audio API for the synthesized instruments |
| Build | Vite 6 with `vite-plugin-electron` |
| Packaging | electron-builder 25 (NSIS installer) |

## Quick start

You need Windows, [Git](https://git-scm.com/), and [Node.js](https://nodejs.org/) 18, 20, or 22 and later.

```bash
git clone https://github.com/ninjakedari/Chord-Launcher.git
cd Chord-Launcher
npm install
npm run dev
```

This opens the app with hot reload and a separate DevTools window.

### Build the installer

There are no published releases yet, so build the installer from source:

```bash
npm run build
```

The installer is written to `release/Chord Launcher Setup 1.0.0.exe`. It is not code-signed, so Windows SmartScreen may show a warning.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app with hot reload |
| `npm run typecheck` | Checks types without writing files |
| `npm run build` | Type-checks, bundles, and creates the Windows installer |
| `npm run build:dir` | Same, but stops at the unpacked app in `release/win-unpacked/` |
| `npm run preview` | Serves the built interface in a browser. Run a build first |

## Usage

### Build and save a chord

<img src="docs/assets/build-and-save.gif" alt="Selecting C4, E4, G4 and B4, recording M as the shortcut, saving the chord and playing it back" width="720" />

1. Click piano keys to hear them and add them to the chord. Click a key again to remove it.
2. Check the detected name, or type your own in **Chord Name**.
3. Click **Change Shortcut**, press the keys you want, then click **Done**. Press <kbd>Esc</kbd> to cancel.
4. Click **Save Chord**. A shortcut is required.

> [!WARNING]
> **Known issue:** if a shortcut is already in use, the app offers to replace it, but accepting leaves both chords on the same shortcut and the older one keeps playing. Pick an unused shortcut, or change or delete the older chord first.

<img src="docs/assets/chord-editor.png" alt="Chord editor showing a detected D7 while recording the shortcut Ctrl + D" width="720" />

### Play chords

Hold a shortcut to sustain its chord and release it to stop. You can also press and hold a chord card with the mouse.

- Shortcuts work only while the Chord Launcher window has focus.
- Shortcuts are ignored while you type in a text field.
- The held keys must match exactly, so <kbd>Ctrl</kbd> + <kbd>1</kbd> and <kbd>1</kbd> can play different chords.

### Find chords

<img src="docs/assets/search-and-filter.gif" alt="Searching the library for minor, filtering by root A, clearing the filters and showing favorites" width="720" />

Search matches a chord's name, root, quality, and shortcut. You can also filter by root, quality, note count, or favorites, and sort by name, root, or most recently used.

<details>
<summary>View the full library screen</summary>

<img src="docs/assets/library.png" alt="Chord library with search, filters, chord cards and page controls" width="720" />

</details>

### Back up and restore

<img src="docs/assets/import-backup.gif" alt="Importing a backup, choosing to use the imported shortcuts and reviewing the summary" width="720" />

**Export** saves your library to a JSON file. **Import** checks a backup and shows what it contains before changing anything.

| Choice | Options |
|---|---|
| Import mode | **Add** to the current library, or **replace** it |
| Duplicates (add mode) | Skip, replace the existing chord, or keep both |
| Shortcut conflicts (add mode) | Keep existing shortcuts, use the imported ones, or skip those chords |

Replace mode first tries to save a copy of the current library to the `backups` folder. The summary shows that file's path when the copy succeeds. For a library you care about, export it yourself before replacing it.

<details>
<summary>View the import review and error screens</summary>

<img src="docs/assets/import-review.png" alt="Import review with counts of new, duplicate and conflicting chords" width="420" />

<img src="docs/assets/import-error.png" alt="Import error stating that the backup format is invalid and no data was modified" width="420" />

</details>

## Instruments

| Type | Sounds |
|---|---|
| Sampled | Acoustic Piano |
| Synthesized | Bright Piano, Electric Piano, Rhodes, Organ, Harpsichord, Synth Pad, Strings, Nylon Guitar, Steel Guitar, Bass, Choir, Vibraphone, Music Box |

The app remembers the last instrument you selected.

## Architecture

The React interface runs in a sandboxed Electron renderer. It has no direct file access. A small preload bridge, `window.chordStorage`, passes load, save, import, and export requests to the main process.

```mermaid
flowchart LR
    subgraph Renderer["Renderer process"]
        UI["React components"] --> Hooks["Hooks"]
        Hooks --> Chords["Chord detection"]
        Hooks --> Backup["Backup validation and merge"]
        Hooks --> Engine["AudioEngine"]
        Engine --> Sampled["SampledPiano (Tone.js)"]
        Engine --> Synth["SynthInstrument (Web Audio)"]
    end
    Hooks --> Bridge["Preload bridge"]
    Bridge -->|IPC| Main["Main process"]
    Main --> Library[("chords.json")]
    Main --> Safety[("backups folder")]
    Main --> Dialogs["Open and save dialogs"]
```

### Playing a saved chord

```mermaid
sequenceDiagram
    actor User
    participant Keys as useKeyboardShortcuts
    participant App
    participant Audio as AudioEngine
    participant Store as useChordStorage

    User->>Keys: Hold shortcut
    Keys->>Keys: Match held keys and modifiers
    Keys->>App: Play chord
    App->>App: Highlight notes
    App->>Store: Update last-used time
    App->>Audio: playChord(notes)
    User->>Keys: Release shortcut
    Keys->>App: Stop chord
    App->>Audio: stopChord(notes)
```

### Importing a backup

```mermaid
flowchart TD
    A["Choose a JSON file"] --> B{"Valid backup?"}
    B -->|No| C["Show error, library unchanged"]
    B -->|Yes| D["Count new chords, duplicates and conflicts"]
    D --> E{"Import mode"}
    E -->|Add| F["Apply duplicate and conflict choices"]
    E -->|Replace| G["Try to save a safety backup"]
    F --> H["Save library"]
    G --> H
    H --> I["Show summary"]
```

### Project structure

```text
Chord-Launcher/
├── build/                  # App icon
├── docs/assets/            # README images
├── electron/
│   ├── main.ts             # Window, file access, dialogs, IPC handlers
│   └── preload.ts          # window.chordStorage bridge
├── public/samples/piano/   # Bundled piano samples and their license
├── src/
│   ├── audio/              # Audio engine and instruments
│   ├── backup/             # Backup creation, validation, merging, tests
│   ├── chords/             # Chord patterns, detection, classification
│   ├── components/         # React components with their styles
│   ├── hooks/              # Audio, storage, shortcuts, import and export
│   ├── keyboard/           # Piano key map and shortcut lookup
│   ├── types/              # Chord, note and backup types
│   ├── App.tsx             # Main screen and app state
│   └── main.tsx            # React entry point
├── index.html              # HTML entry and content security policy
├── package.json            # Scripts, dependencies, installer settings
└── vite.config.ts          # Vite and Electron build setup
```

## Configuration

No environment variables or config files are needed. These are the places to change defaults in the source:

| To change | Edit |
|---|---|
| Keyboard keys that play single piano notes | `PIANO_KEYBOARD_MAP` in `src/keyboard/keyboardMapping.ts` |
| Chord types the app can name | `CHORD_PATTERNS` in `src/chords/chordTypes.ts` |
| Piano range | `PIANO_START` and `PIANO_END` in `src/types/note.ts` |
| Chords per page | `PAGE_SIZE` in `src/components/ChordList/ChordList.tsx` |
| Window size | `createWindow()` in `electron/main.ts` |
| Installer options | `build` in `package.json` |

> [!NOTE]
> Every entry in `PIANO_KEYBOARD_MAP` is currently commented out, so computer keys play saved chords but not single notes. Uncomment entries to turn on the suggested C3 to C5 layout. If a key is also a chord shortcut, the chord takes priority.

### Where data is stored

| Data | Location |
|---|---|
| Chord library | `%APPDATA%\chord-launcher\chords.json` |
| Automatic safety backups | `%APPDATA%\chord-launcher\backups\` |
| Selected instrument | The app's local storage |

Safety backups are named by date, so a second replace on the same day overwrites the first backup.

<details>
<summary>Backup file format</summary>

Notes are MIDI numbers, where 60 is C4.

```json
{
  "format": "chord-launcher",
  "version": 1,
  "exportedAt": "2026-01-01T12:00:00.000Z",
  "application": { "name": "Chord Launcher" },
  "data": {
    "chords": [
      {
        "id": "example-1",
        "name": "C Major",
        "notes": [48, 52, 55],
        "shortcut": { "keys": ["1"], "ctrl": false, "shift": false, "alt": false },
        "root": "C",
        "quality": "Major",
        "favorite": true
      }
    ]
  }
}
```

Each chord needs a `name`, at least one note, and a `shortcut`. The app fills in the other chord fields if they are missing.

</details>

## Testing

The backup code has a standalone test script. There is no `npm test` command yet, so run it with the copy of esbuild that comes with Vite:

```bash
npx esbuild src/backup/backup.test.ts --bundle --platform=node | node -
```

## Troubleshooting

| Problem | What to try |
|---|---|
| A shortcut does nothing | Click an empty part of the window to leave any text field, and make sure no extra keys are held |
| The chord is named "Custom Chord" | It is outside the nine detected types, or is an inverted seventh chord. Type a name yourself |
| "Failed to load piano samples" appears | Check that `public/samples/piano/` is complete, then restart. The other instruments do not need samples |
| The console reports a blocked `blob:` worker | This is expected under the app's content security policy. Audio still works |
| A backup will not import | Read the message in the error window. Your library has not been changed |

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run `npm run typecheck` and the [backup tests](#testing), and include a screenshot for interface changes.

## License and credits

This repository does not include a license for the source code yet.

The piano samples come from the **Salamander Grand Piano V3** by Alexander Holm, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). See the [sample license](public/samples/piano/LICENSE.md).
