'use client';

import { useEffect, useRef } from 'react';
import { ALLOWED_IMAGE_TYPES } from '../../lib/storage';
import { MAX_PRODUCT_IMAGES, moveItem, validateImageSelection, type ImageItem } from '../../lib/productImages';

interface ImagePickerProps {
  id: string;
  label: string;
  items: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  /** Called with the reason a selection was refused, or '' when one was accepted. */
  onError: (message: string) => void;
  disabled?: boolean;
}

const tileButton =
  'w-11 h-11 inline-flex items-center justify-center text-cocoa hover:bg-sand transition disabled:opacity-30 disabled:hover:bg-transparent';

/** Choose several images, then reorder or remove them. The first one is the cover. */
export default function ImagePicker({ id, label, items, onChange, onError, disabled }: ImagePickerProps) {
  // Preview URLs hold the file in memory until revoked.
  const itemsRef = useRef(items);
  itemsRef.current = items;
  useEffect(
    () => () => {
      itemsRef.current.forEach((item) => {
        if (item.kind === 'new') URL.revokeObjectURL(item.url);
      });
    },
    []
  );

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    // Cleared so that choosing the same file again still fires a change.
    e.target.value = '';
    if (files.length === 0) return;

    const problem = validateImageSelection(files, items.length);
    onError(problem ?? '');
    if (problem) return;

    onChange([
      ...items,
      ...files.map((file): ImageItem => ({ key: crypto.randomUUID(), kind: 'new', file, url: URL.createObjectURL(file) })),
    ]);
  };

  const remove = (index: number) => {
    const item = items[index];
    if (item.kind === 'new') URL.revokeObjectURL(item.url);
    onError('');
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div>
      <label htmlFor={id} className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">{label}</label>

      {items.length > 0 && (
        <ol className="flex flex-wrap gap-2 mb-2">
          {items.map((item, index) => (
            <li key={item.key} className="w-[134px] border border-line rounded-sm bg-white overflow-hidden">
              <div className="relative">
                <img
                  src={item.url}
                  alt={index === 0 ? 'Image 1 (cover)' : `Image ${index + 1}`}
                  className="w-full h-24 object-cover bg-sand"
                />
                {index === 0 && (
                  <span aria-hidden="true" className="absolute left-1 top-1 bg-cocoa text-cream text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full">
                    Cover
                  </span>
                )}
              </div>
              <div className="flex justify-between">
                <button type="button" className={tileButton} onClick={() => onChange(moveItem(items, index, -1))} disabled={disabled || index === 0} aria-label={`Move image ${index + 1} left`}>
                  <span aria-hidden="true">←</span>
                </button>
                <button type="button" className={tileButton} onClick={() => remove(index)} disabled={disabled} aria-label={`Remove image ${index + 1}`}>
                  <span aria-hidden="true">×</span>
                </button>
                <button type="button" className={tileButton} onClick={() => onChange(moveItem(items, index, 1))} disabled={disabled || index === items.length - 1} aria-label={`Move image ${index + 1} right`}>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <input
        id={id}
        type="file"
        multiple
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        onChange={handleSelect}
        disabled={disabled || items.length >= MAX_PRODUCT_IMAGES}
        className="w-full text-xs text-taupe-dark file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sand file:text-cocoa hover:file:bg-stone-200 cursor-pointer disabled:cursor-not-allowed"
      />
      <p className="text-xs text-taupe-dark mt-1">
        {items.length} of {MAX_PRODUCT_IMAGES} images. The first is the cover.
      </p>
    </div>
  );
}
