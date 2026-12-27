import type { Product } from './types';

/** Every image of a product in display order, cover first. */
export function productImages(product: Pick<Product, 'image_url' | 'extra_image_urls'>): string[] {
  return [product.image_url, ...(product.extra_image_urls ?? [])];
}
