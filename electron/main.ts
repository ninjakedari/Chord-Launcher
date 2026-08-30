import { app, BrowserWindow, dialog, ipcMain, Menu } from "electron";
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

  ipcMain.handle("chords:export", async (_event, content: string, defaultFilename: string) => {
    try {
      const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
      const { canceled, filePath } = await dialog.showSaveDialog(win, {
        title: "Export Chord Library Backup",
        defaultPath: defaultFilename || "chord-launcher-backup.json",
        filters: [
          { name: "Chord Launcher Backup (*.json)", extensions: ["json"] },
          { name: "JSON Files (*.json)", extensions: ["json"] },
          { name: "All Files", extensions: ["*"] },
        ],
      });

      if (canceled || !filePath) {
        return { canceled: true };
      }

      await fs.writeFile(filePath, content, "utf-8");
      return { canceled: false, filePath };
    } catch (err) {
      return { canceled: false, error: (err as Error).message };
    }
  });

  ipcMain.handle("chords:import", async () => {
    try {
      const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
      const { canceled, filePaths } = await dialog.showOpenDialog(win, {
        title: "Import Chord Library Backup",
        filters: [
          { name: "Chord Launcher Backup (*.json)", extensions: ["json"] },
          { name: "JSON Files (*.json)", extensions: ["json"] },
          { name: "All Files", extensions: ["*"] },
        ],
        properties: ["openFile"],
      });

      if (canceled || filePaths.length === 0) {
        return { canceled: true };
      }

      const filePath = filePaths[0];
      const content = await fs.readFile(filePath, "utf-8");
      return { canceled: false, filePath, content };
    } catch (err) {
      return { canceled: false, error: (err as Error).message };
    }
  });

  ipcMain.handle("chords:autoBackup", async (_event, content: string, defaultFilename: string) => {
    try {
      const backupDir = path.join(app.getPath("userData"), "backups");
      await fs.mkdir(backupDir, { recursive: true });
      const filePath = path.join(backupDir, defaultFilename);
      await fs.writeFile(filePath, content, "utf-8");
      return { success: true, filePath };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  });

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
