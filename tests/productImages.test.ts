import { beforeEach, describe, expect, it, vi } from 'vitest';

const upload = vi.fn();
const remove = vi.fn();
const getPublicUrl = vi.fn();

vi.mock('../lib/supabaseClient', () => ({
  supabase: { storage: { from: vi.fn(() => ({ upload, remove, getPublicUrl })) } },
}));

import {
  MAX_EXTRA_IMAGES,
  moveItem,
  removeImages,
  storageNameFromUrl,
  toImageColumns,
  uploadImageItems,
  validateImageSelection,
  type ImageItem,
} from '../lib/productImages';
import { productImages } from '../lib/gallery';

const BASE = 'https://x.supabase.co/storage/v1/object/public/product-images/';
const png = { type: 'image/png', size: 1 };

function newItem(name: string): ImageItem {
  return { key: name, kind: 'new', url: `blob:${name}`, file: new File(['x'], name, { type: 'image/png' }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  upload.mockResolvedValue({ error: null });
  remove.mockResolvedValue({ error: null });
  getPublicUrl.mockImplementation((name: string) => ({ data: { publicUrl: BASE + name } }));
});

describe('validateImageSelection', () => {
  it('allows a cover and 5 extra images, not 6', () => {
    expect(MAX_EXTRA_IMAGES).toBe(5);
    expect(validateImageSelection(Array(6).fill(png), 0)).toBeNull();
    expect(validateImageSelection(Array(7).fill(png), 0)).toMatch(/at most 6 images/);
  });

  it('counts the images already there', () => {
    expect(validateImageSelection([png], 5)).toBeNull();
    expect(validateImageSelection([png, png], 5)).toMatch(/at most 6 images/);
  });

  it('applies the type and size checks to every file', () => {
    expect(validateImageSelection([png, { type: 'text/html', size: 1 }], 0)).toMatch(/JPEG, PNG/);
    expect(validateImageSelection([png, { type: 'image/png', size: 11 * 1024 * 1024 }], 0)).toMatch(/too large/);
  });
});

describe('image order', () => {
  it('puts the cover first and splits it back out', () => {
    expect(productImages({ image_url: 'a', extra_image_urls: ['b', 'c'] })).toEqual(['a', 'b', 'c']);
    expect(toImageColumns(['b', 'a'])).toEqual({ image_url: 'b', extra_image_urls: ['a'] });
    expect(toImageColumns(['a'])).toEqual({ image_url: 'a', extra_image_urls: [] });
  });

  it('moves an item one step and ignores moves past either end', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });
});

describe('removeImages', () => {
  it('reads the file name only from URLs in the bucket', () => {
    expect(storageNameFromUrl(`${BASE}a%20b.png?v=1`)).toBe('a b.png');
    expect(storageNameFromUrl('https://example.com/a.png')).toBeNull();
    expect(storageNameFromUrl(BASE)).toBeNull();
  });

  it('removes bucket files and skips other URLs', async () => {
    await removeImages([`${BASE}a.png`, 'https://example.com/b.png']);
    expect(remove).toHaveBeenCalledWith(['a.png']);
  });

  it('never throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    remove.mockRejectedValue(new Error('offline'));
    await expect(removeImages([`${BASE}a.png`])).resolves.toBeUndefined();
  });
});

describe('uploadImageItems', () => {
  it('uploads only new items and keeps the order', async () => {
    const saved: ImageItem = { key: 's', kind: 'saved', url: `${BASE}old.png` };
    const { urls, uploaded } = await uploadImageItems([newItem('one.png'), saved]);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(urls).toEqual([uploaded[0], `${BASE}old.png`]);
  });

  it('removes what was already uploaded when a later upload fails', async () => {
    upload.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: new Error('boom') });
    const saved: ImageItem = { key: 's', kind: 'saved', url: `${BASE}old.png` };

    await expect(uploadImageItems([saved, newItem('one.png'), newItem('two.png')])).rejects.toThrow('boom');

    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith([upload.mock.calls[0][0]]);
  });
});
