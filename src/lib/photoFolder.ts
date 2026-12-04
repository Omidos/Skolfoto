import JSZip from 'jszip';
import {
  getReceiptPhotoFilename,
  getStudentPhotoFilename,
  Student,
} from '../types';

declare global {
  interface Window {
    showDirectoryPicker?: (options?: {
      id?: string;
      mode?: 'read' | 'readwrite';
      startIn?: string;
    }) => Promise<FileSystemDirectoryHandle>;
  }
}

export interface DirectoryHandleWithPermission extends FileSystemDirectoryHandle {
  queryPermission?: (descriptor: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (descriptor: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
}

export function isFolderSyncSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return await res.blob();
}

export async function pickLocalPhotoFolder(): Promise<FileSystemDirectoryHandle> {
  if (!window.showDirectoryPicker) {
    throw new Error(
      'Din webbläsare stöder inte direkt mappskrivning. Använd istället nedladdning av foto.zip.'
    );
  }
  try {
    return await window.showDirectoryPicker({
      id: 'skolkortet-foto',
      mode: 'readwrite',
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Mappval avbröts.');
    }
    if (err instanceof DOMException && err.name === 'SecurityError') {
      throw new Error(
        'Direkt mappåtkomst blockeras i inbäddad vy. Öppna appen i egen flik eller använd "Ladda ner foto-mapp (ZIP)".'
      );
    }
    throw err;
  }
}

export async function ensureFolderWritePermission(
  handle: FileSystemDirectoryHandle
): Promise<boolean> {
  const h = handle as DirectoryHandleWithPermission;
  if (typeof h.queryPermission === 'function') {
    const current = await h.queryPermission({ mode: 'readwrite' });
    if (current === 'granted') return true;
  }
  if (typeof h.requestPermission === 'function') {
    const requested = await h.requestPermission({ mode: 'readwrite' });
    return requested === 'granted';
  }
  return true;
}

export async function writeDataUrlToLocalFolder(
  dirHandle: FileSystemDirectoryHandle,
  filename: string,
  dataUrl: string
): Promise<void> {
  const granted = await ensureFolderWritePermission(dirHandle);
  if (!granted) {
    throw new Error('Behörighet saknas för att skriva till den lokala foto-mappen.');
  }
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  const blob = await dataUrlToBlob(dataUrl);
  await writable.write(blob);
  await writable.close();
}

export async function syncAllPhotosToLocalFolder(
  dirHandle: FileSystemDirectoryHandle,
  students: Student[]
): Promise<{ portraitsWritten: number; receiptsWritten: number }> {
  const granted = await ensureFolderWritePermission(dirHandle);
  if (!granted) {
    throw new Error('Behörighet nekades för att skriva till mappen.');
  }
  let portraitsWritten = 0;
  let receiptsWritten = 0;

  for (const student of students) {
    if (student.photoDataUrl) {
      await writeDataUrlToLocalFolder(
        dirHandle,
        getStudentPhotoFilename(student),
        student.photoDataUrl
      );
      portraitsWritten++;
    }
    if (student.receiptImageDataUrl) {
      await writeDataUrlToLocalFolder(
        dirHandle,
        getReceiptPhotoFilename(student),
        student.receiptImageDataUrl
      );
      receiptsWritten++;
    }
  }
  return { portraitsWritten, receiptsWritten };
}

export async function downloadPhotosFolderZip(students: Student[]): Promise<number> {
  const zip = new JSZip();
  const fotoDir = zip.folder('foto');
  const receiptDir = zip.folder('foto/kvittenser');
  let count = 0;

  for (const student of students) {
    if (student.photoDataUrl && fotoDir) {
      const blob = await dataUrlToBlob(student.photoDataUrl);
      fotoDir.file(getStudentPhotoFilename(student), blob);
      count++;
    }
    if (student.receiptImageDataUrl && receiptDir) {
      const blob = await dataUrlToBlob(student.receiptImageDataUrl);
      receiptDir.file(getReceiptPhotoFilename(student), blob);
      count++;
    }
  }

  const content = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(content, `foto_${new Date().toISOString().slice(0, 10)}.zip`);
  return count;
}

export async function createCompressedThumbnail(
  sourceDataUrl: string,
  maxW = 210,
  maxH = 280,
  quality = 0.76
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(sourceDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(sourceDataUrl);
      }
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
}
