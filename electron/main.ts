import { app, BrowserWindow, ipcMain, Menu } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface StoredShortcut {
  keys: string[];
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
}

interface StoredChord {
  id: string;
  name: string;
  shortcut: StoredShortcut | string;
  notes: number[];
  root?: string;
  quality?: string;
  favorite?: boolean;
  lastUsedAt?: number;
}

function getChordsFilePath(): string {
  return path.join(app.getPath("userData"), "chords.json");
}

async function readChords(): Promise<StoredChord[]> {
  try {
    const data = await fs.readFile(getChordsFilePath(), "utf-8");
    const parsed = JSON.parse(data) as StoredChord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeChords(chords: StoredChord[]): Promise<void> {
  await fs.writeFile(
    getChordsFilePath(),
    JSON.stringify(chords, null, 2),
    "utf-8",
  );
}

function createWindow(): void {
  console.log(
  "ICON:",
  path.join(__dirname, "../build/pigPiano.ico")
);
  const mainWindow = new BrowserWindow({
    width: 1100,
    height: 820,
    minWidth: 800,
    icon: path.join(__dirname, "../build/pigPiano.ico"),
    minHeight: 600,
    title: "Chord Launcher",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

app.whenReady().then(() => {
  ipcMain.handle("chords:load", () => readChords());
  ipcMain.handle("chords:save", (_event, chords: StoredChord[]) =>
    writeChords(chords),
  );

  Menu.setApplicationMenu(null);
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
