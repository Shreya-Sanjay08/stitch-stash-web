import { describe, expect, it } from 'vitest';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  buildImageFileName,
  validateImageFile,
} from '../lib/storage';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

describe('buildImageFileName', () => {
  it('returns a different name on each call', () => {
    const file = { name: 'a.png' };
    expect(buildImageFileName(file)).not.toBe(buildImageFileName(file));
  });

  it('lowercases the extension and ignores spaces in the name', () => {
    expect(buildImageFileName({ name: 'my photo.JPG' })).toMatch(new RegExp(`^${UUID}\.jpg$`));
  });

  it('falls back to jpg when there is no extension', () => {
    expect(buildImageFileName({ name: 'noext' })).toMatch(new RegExp(`^${UUID}\.jpg$`));
  });

  it('uses the last extension of a multi-dot name', () => {
    expect(buildImageFileName({ name: 'a.b.c.png' })).toMatch(new RegExp(`^${UUID}\.png$`));
  });

  it('rejects weird extensions and falls back to jpg', () => {
    expect(buildImageFileName({ name: 'x.p/n g' })).toMatch(new RegExp(`^${UUID}\.jpg$`));
    expect(buildImageFileName({ name: 'x.toolongext' })).toMatch(new RegExp(`^${UUID}\.jpg$`));
    expect(buildImageFileName({ name: 'x.pñg' })).toMatch(new RegExp(`^${UUID}\.jpg$`));
  });

  it('derives the extension from the MIME type when the name has none', () => {
    expect(buildImageFileName({ name: 'photo', type: 'image/png' })).toMatch(/\.png$/);
    expect(buildImageFileName({ name: 'photo', type: 'image/jpeg' })).toMatch(/\.jpg$/);
    expect(buildImageFileName({ name: 'photo', type: 'image/webp' })).toMatch(/\.webp$/);
    expect(buildImageFileName({ name: 'photo', type: 'image/gif' })).toMatch(/\.gif$/);
  });

  it('lets an accepted MIME type override a misleading filename extension', () => {
    expect(buildImageFileName({ name: 'evil.html', type: 'image/png' })).toMatch(/\.png$/);
  });

  it('no longer maps HEIC, which the bucket does not accept', () => {
    expect(buildImageFileName({ name: 'photo', type: 'image/heic' })).toMatch(/\.jpg$/);
  });

  it('falls back to jpg for an unknown MIME type', () => {
    expect(buildImageFileName({ name: 'photo', type: 'application/x-foo' })).toMatch(/\.jpg$/);
  });

  it('exposes the same types and limit the bucket enforces', () => {
    expect(ALLOWED_IMAGE_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    expect(MAX_IMAGE_BYTES).toBe(10 * 1024 * 1024);
  });
});

describe('validateImageFile', () => {
  it('accepts each allowed type at the size limit', () => {
    for (const type of ALLOWED_IMAGE_TYPES) {
      expect(validateImageFile({ type, size: MAX_IMAGE_BYTES })).toBeNull();
    }
  });

  it('rejects a file over the size limit', () => {
    expect(validateImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 })).toMatch(/too large/);
  });

  it('rejects HEIC, SVG, other types and a missing type', () => {
    expect(validateImageFile({ type: 'image/heic', size: 1 })).toMatch(/JPEG, PNG, WebP or GIF/);
    expect(validateImageFile({ type: 'image/svg+xml', size: 1 })).toMatch(/JPEG, PNG, WebP or GIF/);
    expect(validateImageFile({ type: 'text/html', size: 1 })).toMatch(/JPEG, PNG, WebP or GIF/);
    expect(validateImageFile({ size: 1 })).toMatch(/JPEG, PNG, WebP or GIF/);
  });
});
