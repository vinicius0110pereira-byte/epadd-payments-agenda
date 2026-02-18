/**
 * Tauri utilities for detecting and using native features
 */

// Check if running in Tauri
export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI__' in window;
}

// Lazy-load Tauri dialog API
let dialogModule: typeof import('@tauri-apps/plugin-dialog') | null = null;

async function getDialogModule() {
  if (!isTauri()) return null;
  if (dialogModule) return dialogModule;

  try {
    dialogModule = await import('@tauri-apps/plugin-dialog');
    return dialogModule;
  } catch (e) {
    console.warn('Tauri dialog plugin not available:', e);
    return null;
  }
}

export interface SaveFileOptions {
  defaultPath?: string;
  filters?: { name: string; extensions: string[] }[];
}

export interface OpenFileOptions {
  filters?: { name: string; extensions: string[] }[];
  multiple?: boolean;
}

/**
 * Save file using native dialog (Tauri) or download link (web)
 */
export async function saveFile(
  content: string,
  filename: string,
  options?: SaveFileOptions
): Promise<boolean> {
  const dialog = await getDialogModule();

  if (dialog) {
    // Tauri native file dialog
    const path = await dialog.save({
      defaultPath: options?.defaultPath || filename,
      filters: options?.filters,
    });

    if (path) {
      const { writeTextFile } = await import('@tauri-apps/plugin-fs');
      await writeTextFile(path, content);
      return true;
    }
    return false;
  }

  // Web fallback: create download link
  const blob = new Blob([content], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

/**
 * Open file using native dialog (Tauri) or file input (web)
 */
export async function openFile(options?: OpenFileOptions): Promise<string | null> {
  const dialog = await getDialogModule();

  if (dialog) {
    // Tauri native file dialog
    const path = await dialog.open({
      filters: options?.filters,
      multiple: false,
    });

    if (path && typeof path === 'string') {
      const { readTextFile } = await import('@tauri-apps/plugin-fs');
      return await readTextFile(path);
    }
    return null;
  }

  // Web fallback: use file input
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = options?.filters?.map((f) => f.extensions.map((e) => `.${e}`).join(',')).join(',') || '*';

    input.onchange = async () => {
      const file = input.files?.[0];
      if (file) {
        resolve(await file.text());
      } else {
        resolve(null);
      }
    };

    input.click();
  });
}
