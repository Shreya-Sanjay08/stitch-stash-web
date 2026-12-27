'use client';

import { useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import {
  removeImages,
  toImageColumns,
  uploadImageItems,
  type ImageItem,
} from '../../lib/productImages';
import { validateProductInput } from '../../lib/productForm';
import type { Product } from '../../lib/types';
import { productImages } from '../../lib/gallery';
import ImagePicker from './ImagePicker';

interface EditProductFormProps {
  product: Product;
  onSaved: () => void;
  onCancel: () => void;
}

export default function EditProductForm({ product, onSaved, onCancel }: EditProductFormProps) {
  const [title, setTitle] = useState(product.title);
  const [description, setDescription] = useState(product.description ?? '');
  const [price, setPrice] = useState(String(product.price_aed));
  const [priceFrom, setPriceFrom] = useState(product.price_from);
  const [images, setImages] = useState<ImageItem[]>(() =>
    productImages(product).map((url, index) => ({ key: `saved-${index}`, kind: 'saved', url }))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const result = validateProductInput({ title, description, price });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (images.length === 0) {
      setError('Please keep at least one image for this creation.');
      return;
    }

    setSaving(true);
    let uploaded: string[] = [];

    try {
      const upload = await uploadImageItems(images);
      uploaded = upload.uploaded;

      const { data, error: updateError } = await supabase
        .from('products')
        .update({ ...result.value, price_from: priceFrom, ...toImageColumns(upload.urls) })
        .eq('id', product.id)
        .select('id');
      if (updateError) throw updateError;
      // RLS refuses by matching no rows, without an error.
      if (!data?.length) throw new Error('No product was updated.');

      // Only now that the row no longer points at them.
      await removeImages(productImages(product).filter((url) => !upload.urls.includes(url)));

      onSaved();
    } catch (err) {
      console.error('Error saving product:', err);
      // Best effort: don't leave orphaned uploads behind.
      await removeImages(uploaded);
      setError("We couldn't save your changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-cream p-4 rounded-sm border border-line space-y-3 mt-2"
    >
      {error && (
        <div role="alert" className="bg-cream text-brand-orange-dark p-3 rounded-full text-xs font-medium border border-brand-orange">
          {error}
        </div>
      )}

      <div>
        <label htmlFor={`edit-title-${product.id}`} className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Product Title</label>
        <input
          id={`edit-title-${product.id}`}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={saving}
          className="w-full px-3 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive"
        />
      </div>

      <div>
        <label htmlFor={`edit-description-${product.id}`} className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Description</label>
        <textarea
          id={`edit-description-${product.id}`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          disabled={saving}
          className="w-full px-3 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive"
        />
      </div>

      <div>
        <label htmlFor={`edit-price-${product.id}`} className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Price (AED)</label>
        <input
          id={`edit-price-${product.id}`}
          type="number"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          disabled={saving}
          className="w-full px-3 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive"
        />
      </div>

      <label className="flex items-center gap-2 min-h-[44px] text-sm text-cocoa cursor-pointer">
        <input
          type="checkbox"
          checked={priceFrom}
          onChange={(e) => setPriceFrom(e.target.checked)}
          disabled={saving}
          className="w-4 h-4 accent-brand-olive"
        />
        Price starts from
      </label>

      <ImagePicker
        id={`edit-images-${product.id}`}
        label="Images"
        items={images}
        onChange={setImages}
        onError={setError}
        disabled={saving}
      />

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 min-h-[44px] bg-cocoa text-cream rounded-full text-sm tracking-wide hover:bg-cocoa/90 transition disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="flex-1 min-h-[44px] bg-white text-cocoa border border-line rounded-full text-sm font-medium hover:bg-sand transition disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
