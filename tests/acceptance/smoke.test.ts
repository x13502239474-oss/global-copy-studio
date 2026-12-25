import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

describe('Production Build & PWA / GitHub Pages Subpath Acceptance Smoke Tests', () => {
  it('builds dist/index.html with relative asset paths safe for GitHub Pages subpaths', () => {
    const indexPath = path.join(DIST_DIR, 'index.html');
    expect(existsSync(indexPath), 'dist/index.html must exist (run npm run build first)').toBe(true);

    const html = readFileSync(indexPath, 'utf-8');
    expect(html).toContain('Global Copy Studio');
    // Ensure scripts/stylesheets do not hardcode root-absolute /assets/ when built with ./ or subpath
    expect(html).not.toMatch(/src="\/assets\//);
    expect(html).not.toMatch(/href="\/assets\//);
  });

  it('generates valid PWA manifest.webmanifest and Service Worker sw.js without embedded secrets', () => {
    const manifestPath = path.join(DIST_DIR, 'manifest.webmanifest');
    const swPath = path.join(DIST_DIR, 'sw.js');
    const noJekyllPath = path.join(DIST_DIR, '.nojekyll');

    expect(existsSync(manifestPath), 'dist/manifest.webmanifest must exist').toBe(true);
    expect(existsSync(swPath), 'dist/sw.js must exist').toBe(true);
    expect(existsSync(noJekyllPath), 'dist/.nojekyll must exist').toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as {
      name: string;
      display: string;
      start_url: string;
      icons: { src: string }[];
    };
    expect(manifest.name).toContain('Global Copy Studio');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('./');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);

    const swContent = readFileSync(swPath, 'utf-8');
    expect(swContent.length).toBeGreaterThan(200);
    expect(swContent).not.toMatch(/sk-[a-zA-Z0-9]{16,}/);
  });
});
