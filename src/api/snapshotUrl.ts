import { encodeBase64 } from './bytes';

const revokers = new Map<string, () => void>();

type UrlApi = {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL?: (url: string) => void;
};

/**
 * Prefer a blob URL so the image view does not send its own request.
 * Call revokeSnapshotUrl when the image is replaced or the screen closes.
 * A data URI is the fallback where blob URLs are unavailable.
 */
export function createSnapshotUrl(bytes: Uint8Array): string {
  const BlobCtor = (globalThis as { Blob?: typeof Blob }).Blob;
  const urlApi = (globalThis as { URL?: UrlApi }).URL;
  if (BlobCtor && typeof urlApi?.createObjectURL === 'function') {
    try {
      const blob = new BlobCtor([bytes as unknown as BlobPart], { type: 'image/jpeg' });
      const url = urlApi.createObjectURL(blob);
      if (typeof urlApi.revokeObjectURL === 'function') {
        const revoke = urlApi.revokeObjectURL.bind(urlApi);
        revokers.set(url, () => revoke(url));
      }
      return url;
    } catch {
      // Some runtimes expose Blob without a working implementation.
    }
  }
  return `data:image/jpeg;base64,${encodeBase64(bytes)}`;
}

export function revokeSnapshotUrl(url: string): void {
  const revoke = revokers.get(url);
  if (!revoke) return;
  revokers.delete(url);
  revoke();
}
