const readFile = require('fs').readFileSync as {
  (file: string, encoding: 'utf8'): string;
  (file: string): Uint8Array;
};

function pngSize(file: string): { width: number; height: number } {
  const data = new Uint8Array(readFile(file));
  expect(String.fromCharCode(data[1] ?? 0, data[2] ?? 0, data[3] ?? 0)).toBe('PNG');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe('web push static files', () => {
  it('links the manifest with credentials and the Apple standalone tags', () => {
    const html = readFile('public/index.html', 'utf8');
    expect(html).toContain('%LANG_ISO_CODE%');
    expect(html).toContain('%WEB_TITLE%');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-title" content="Catstream"');
    expect(html).toContain(
      '<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials" />',
    );
    expect(html).toContain(
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" crossorigin="use-credentials" />',
    );
    expect(html).toContain("navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })");
  });

  it('describes a standalone app with root icons', () => {
    const manifest = JSON.parse(readFile('public/manifest.webmanifest', 'utf8')) as {
      name: string;
      short_name: string;
      start_url: string;
      scope: string;
      display: string;
      icons: { src: string; sizes: string }[];
    };
    expect(manifest).toMatchObject({
      name: 'Catstream',
      short_name: 'Catstream',
      start_url: '/',
      scope: '/',
      display: 'standalone',
    });
    expect(manifest.icons.map((icon) => `${icon.src} ${icon.sizes}`)).toEqual([
      '/icon-192.png 192x192',
      '/icon-512.png 512x512',
      '/apple-touch-icon.png 180x180',
    ]);
  });

  it('ships the icon sizes named by the manifest', () => {
    expect(pngSize('public/icon-192.png')).toEqual({ width: 192, height: 192 });
    expect(pngSize('public/icon-512.png')).toEqual({ width: 512, height: 512 });
    expect(pngSize('public/apple-touch-icon.png')).toEqual({ width: 180, height: 180 });
  });
});