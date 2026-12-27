'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { Product } from '../../lib/types';
import { productImages } from '../../lib/gallery';
import Link from 'next/link';
import {
  removeImages,
  toImageColumns,
  uploadImageItems,
  type ImageItem,
} from '../../lib/productImages';
import { validateProductInput } from '../../lib/productForm';
import EditProductForm from '../../components/admin/EditProductForm';
import ImagePicker from '../../components/admin/ImagePicker';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import Toasts, { useToasts } from '../../components/admin/Toasts';
import { friendlyError } from '../../lib/friendlyError';

export default function AdminPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [priceFrom, setPriceFrom] = useState(false);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const { toasts, dismiss, success, error: toastError } = useToasts();

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching inventory:', error);
      setLoadError(true);
    } else if (data) {
      setLoadError(false);
      setProducts(data);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSuccessMessage('');

    const result = validateProductInput({ title, description, price });
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    if (images.length === 0) {
      setFormError('Please choose an image for this creation.');
      return;
    }

    setLoading(true);
    let uploaded: string[] = [];

    try {
      // 1. Upload the images to the 'product-images' bucket
      const upload = await uploadImageItems(images);
      uploaded = upload.uploaded;

      // 2. Insert product record into the 'products' table
      const { error: dbError } = await supabase.from('products').insert([
        {
          ...result.value,
          price_from: priceFrom,
          ...toImageColumns(upload.urls),
          status: 'available',
        },
      ]);

      if (dbError) throw dbError;

      setSuccessMessage('✨ Product added successfully!');
      setTitle('');
      setDescription('');
      setPrice('');
      setPriceFrom(false);
      images.forEach((item) => URL.revokeObjectURL(item.url));
      setImages([]);
      fetchInventory();
    } catch (error: any) {
      console.error('Error adding product:', error);
      await removeImages(uploaded);
      toastError(friendlyError('add this creation', error));
    } finally {
      setLoading(false);
    }
  };

  const askDelete = (product: Product) => {
    setDeleteError('');
    setPendingDelete(product);
  };

  const cancelDelete = useCallback(() => {
    setPendingDelete(null);
    setDeleteError('');
  }, []);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const { data, error } = await supabase
        .from('products')
        .delete()
        .eq('id', pendingDelete.id)
        .select('image_url, extra_image_urls');
      if (error) throw error;
      // Only the files of rows the database says it deleted.
      await removeImages((data ?? []).flatMap(productImages));
      const name = pendingDelete.title;
      setPendingDelete(null);
      success(`Deleted "${name}"`);
      fetchInventory();
    } catch (error) {
      console.error('Error deleting product:', error);
      setDeleteError(friendlyError('delete this creation', error));
    } finally {
      setDeleting(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    const { error } = await supabase
      .from('products')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      console.error('Error updating status:', error);
      toastError(friendlyError('update the status', error));
    } else {
      fetchInventory();
    }
  };

  return (
    <main className="min-h-screen p-6 md:p-12 max-w-4xl mx-auto bg-cream text-cocoa font-sans">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="font-display text-4xl font-medium text-cocoa">Stitch Stash Admin</h1>
          <p className="text-sm text-taupe-dark mt-1">Manage your catalog and add new handmade creations.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-cocoa hover:text-brand-olive-dark font-medium text-sm bg-white border border-line px-4 min-h-[44px] inline-flex items-center rounded-full transition"
          >
            ← Back to Store
          </Link>
          <button
            onClick={handleSignOut}
            className="text-cocoa hover:text-brand-olive-dark font-medium text-sm bg-white border border-line px-4 min-h-[44px] inline-flex items-center rounded-full transition"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Add Product Form */}
        <div className="md:col-span-1">
          <form onSubmit={handleSubmit} className="bg-white p-6 rounded-sm border border-line space-y-4 sticky top-6">
            <h2 className="font-display text-2xl font-medium text-cocoa pb-2 border-b border-line">Add New Creation</h2>
            
            {formError && (
              <div role="alert" className="bg-cream text-brand-orange-dark p-3 rounded-full text-xs font-medium border border-brand-orange">
                {formError}
              </div>
            )}

            {successMessage && (
              <div className="bg-sand text-cocoa p-3 rounded-full text-xs font-medium border border-line">
                {successMessage}
              </div>
            )}

            <div>
              <label className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Product Title</label>
              <input 
                type="text" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                required
                placeholder="e.g., Tulip Bouquet"
                className="w-full px-3 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Description</label>
              <textarea 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                rows={2}
                placeholder="Yarn details..."
                className="w-full px-3 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-widest text-taupe-dark mb-1.5">Price (AED)</label>
              <input 
                type="number" 
                step="0.01"
                value={price} 
                onChange={(e) => setPrice(e.target.value)} 
                required
                placeholder="120"
                className="w-full px-3 py-2 rounded-sm border border-line text-sm bg-white text-cocoa focus:outline-none focus:border-brand-olive focus:ring-1 focus:ring-brand-olive"
              />
            </div>

            <label className="flex items-center gap-2 min-h-[44px] text-sm text-cocoa cursor-pointer">
              <input
                type="checkbox"
                checked={priceFrom}
                onChange={(e) => setPriceFrom(e.target.checked)}
                className="w-4 h-4 accent-brand-olive"
              />
              Price starts from
            </label>

            <ImagePicker
              id="add-images"
              label="Images"
              items={images}
              onChange={setImages}
              onError={setFormError}
              disabled={loading}
            />

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-cocoa text-cream min-h-[44px] rounded-full text-sm tracking-wide hover:bg-cocoa/90 transition disabled:opacity-50"
            >
              {loading ? 'Uploading...' : 'Publish Creation'}
            </button>
          </form>
        </div>

        {/* Inventory List */}
        <div className="md:col-span-2 space-y-4">
          <h2 className="font-display text-2xl font-medium text-cocoa">Current Inventory ({products.length})</h2>
          
          {loadError && (
            <div role="alert" className="bg-cream text-brand-orange-dark p-3 rounded-full text-sm font-medium border border-brand-orange">
              Couldn&apos;t load inventory. Please refresh the page.
            </div>
          )}

          {products.length > 0 ? (
            <div className="space-y-3">
              {products.map((product) => (
                <div key={product.id}>
                <div className="bg-white p-4 rounded-sm border border-line flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img 
                      src={product.image_url} 
                      alt={product.title} 
                      className="w-16 h-16 object-cover rounded-full border border-line"
                    />
                    <div>
                      <h3 className="font-display font-medium text-cocoa text-lg">{product.title}</h3>
                      <p className="text-xs text-taupe-dark font-medium mb-1.5">{product.price_from ? `From AED ${product.price_aed}` : `${product.price_aed} AED`}</p>
                      
                      {/* Status Dropdown */}
                      <select
                        value={product.status}
                        onChange={(e) => handleStatusChange(product.id, e.target.value)}
                        className={`text-xs px-2.5 py-1 rounded-lg font-medium border border-line focus:outline-none focus:ring-1 focus:ring-brand-olive cursor-pointer ${
                          product.status === 'available' 
                            ? 'bg-sand text-cocoa' 
                            : 'bg-cream text-brand-orange-dark'
                        }`}
                      >
                        <option value="available">Available</option>
                        <option value="sold_out">Sold Out</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditingId(editingId === product.id ? null : product.id)}
                      className="text-xs min-h-[44px] bg-sand text-cocoa px-4 rounded-full hover:bg-line font-medium transition"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => askDelete(product)}
                      className="text-xs min-h-[44px] bg-cream border border-line text-brand-orange-dark px-4 rounded-full hover:bg-sand font-medium transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {editingId === product.id && (
                  <EditProductForm
                    key={product.id}
                    product={product}
                    onSaved={() => {
                      setEditingId(null);
                      setSuccessMessage('Changes saved');
                      fetchInventory();
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white p-8 rounded-sm border border-line text-center text-taupe-dark">
              <p className="text-sm">No items in your inventory yet. Add one using the form!</p>
            </div>
          )}
        </div>

      </div>
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this creation?"
        message={pendingDelete ? `"${pendingDelete.title}" and its photos will be removed for good.` : undefined}
        confirmLabel="Delete"
        busyLabel="Deleting..."
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
      <Toasts toasts={toasts} onDismiss={dismiss} />
    </main>
  );
}