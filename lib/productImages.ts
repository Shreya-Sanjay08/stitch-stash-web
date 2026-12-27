import { supabase } from './supabaseClient';
import { buildImageFileName, validateImageFile } from './storage';
import type { Product } from './types';

// The cover plus the 5 extras allowed by the products_extra_images_max CHECK
// (supabase/migrations/*_product_gallery.sql).
export const MAX_EXTRA_IMAGES = 5;
export const MAX_PRODUCT_IMAGES = MAX_EXTRA_IMAGES + 1;

const BUCKET = 'product-images';
const PUBLIC_PATH = `/storage/v1/object/public/${BUCKET}/`;

/** One thumbnail in the admin form: already stored, or chosen and not yet uploaded. */
export type ImageItem =
  | { key: string; kind: 'saved'; url: string }
  | { key: string; kind: 'new'; url: string; file: File };

/** Every image of a product in display order, cover first. */
export function productImages(product: Pick<Product, 'image_url' | 'extra_image_urls'>): string[] {
  return [product.image_url, ...(product.extra_image_urls ?? [])];
}

/** Splits the ordered image URLs into the two columns they are stored in. */
export function toImageColumns(urls: string[]) {
  const [image_url, ...extra_image_urls] = urls;
  return { image_url, extra_image_urls };
}

/** Why these files cannot be added to a product that already has `existingCount` images. */
export function validateImageSelection(
  files: { type?: string; size: number }[],
  existingCount: number
): string | null {
  if (existingCount + files.length > MAX_PRODUCT_IMAGES) {
    return `A creation can have at most ${MAX_PRODUCT_IMAGES} images (a cover and ${MAX_EXTRA_IMAGES} more).`;
  }
  for (const file of files) {
    const problem = validateImageFile(file);
    if (problem) return problem;
  }
  return null;
}

/** The new position list after moving one item left (-1) or right (+1). */
export function moveItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** The file name inside our bucket, or null for a URL that does not point into it. */
export function storageNameFromUrl(url: string): string | null {
  const start = url.indexOf(PUBLIC_PATH);
  if (start === -1) return null;
  const name = url.slice(start + PUBLIC_PATH.length).split(/[?#]/)[0];
  return name ? decodeURIComponent(name) : null;
}

/** Best effort: a failure leaves an orphaned file, which must not fail the caller. */
export async function removeImages(urls: string[]): Promise<void> {
  const names = urls.map(storageNameFromUrl).filter((name): name is string => name !== null);
  if (names.length === 0) return;
  try {
    const { error } = await supabase.storage.from(BUCKET).remove(names);
    if (error) console.error('Error removing images:', error);
  } catch (error) {
    console.error('Error removing images:', error);
  }
}

/**
 * Uploads the new items one at a time and returns every item's public URL in
 * order. If one upload fails, the ones already made are removed and it throws.
 */
export async function uploadImageItems(
  items: ImageItem[]
): Promise<{ urls: string[]; uploaded: string[] }> {
  const urls: string[] = [];
  const uploaded: string[] = [];

  try {
    for (const item of items) {
      if (item.kind === 'saved') {
        urls.push(item.url);
        continue;
      }
      const fileName = buildImageFileName(item.file);
      const { error } = await supabase.storage.from(BUCKET).upload(fileName, item.file);
      if (error) throw error;
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(fileName);
      urls.push(data.publicUrl);
      uploaded.push(data.publicUrl);
    }
  } catch (error) {
    await removeImages(uploaded);
    throw error;
  }

  return { urls, uploaded };
}
