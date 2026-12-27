// Mirrors the product-images bucket's limits in Supabase (see
// supabase/migrations/*_bucket_limits.sql); the bucket is what enforces them.
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const TYPE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const ALLOWED_IMAGE_TYPES = Object.keys(TYPE_EXTENSIONS);

export function buildImageFileName(file: { name: string; type?: string }): string {
  // The announced type decides the extension when it is one we accept, so a
  // misleading filename cannot pick it. The name is only a fallback.
  const typeExt = TYPE_EXTENSIONS[(file.type ?? '').toLowerCase()];
  const dot = file.name.lastIndexOf('.');
  const rawExt = dot > 0 ? file.name.slice(dot + 1).toLowerCase() : '';
  const ext = typeExt ?? (/^[a-z0-9]{1,5}$/.test(rawExt) ? rawExt : 'jpg');

  return `${crypto.randomUUID()}.${ext}`;
}

// Friendly pre-check so the owner sees a clear message instead of a raw Storage
// error. The bucket enforces the same limits, so this is never the only guard.
export function validateImageFile(file: { type?: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes((file.type ?? '').toLowerCase())) {
    return 'Please choose a JPEG, PNG, WebP or GIF image.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `That image is too large. Please keep it under ${MAX_IMAGE_BYTES / (1024 * 1024)} MB.`;
  }
  return null;
}
