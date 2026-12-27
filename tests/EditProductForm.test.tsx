import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '../lib/types';

const calls: string[] = [];
const eq = vi.fn();
const select = vi.fn();
const update = vi.fn();
const upload = vi.fn();
const remove = vi.fn();
const getPublicUrl = vi.fn();

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: vi.fn(() => ({ update })),
    storage: { from: vi.fn(() => ({ upload, remove, getPublicUrl })) },
  },
}));

import EditProductForm from '../components/admin/EditProductForm';

const BASE = 'https://x.supabase.co/storage/v1/object/public/product-images/';

const product: Product = {
  id: 'p1',
  title: 'Tulip Bouquet',
  description: 'Soft yarn',
  price_aed: 120,
  image_url: `${BASE}old.jpg`,
  status: 'available',
  extra_image_urls: [],
  price_from: false,
  created_at: '2024-01-01T00:00:00.000Z',
};

const png = (name = 'new.png') => new File(['x'], name, { type: 'image/png' });

function setup(overrides: Partial<Product> = {}) {
  const onSaved = vi.fn();
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(<EditProductForm product={{ ...product, ...overrides }} onSaved={onSaved} onCancel={onCancel} />);
  return { onSaved, onCancel, user };
}

describe('EditProductForm', () => {
  beforeEach(() => {
    calls.length = 0;
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    select.mockImplementation(async () => {
      calls.push('update');
      return { data: [{ id: 'p1' }], error: null };
    });
    eq.mockImplementation(() => ({ select }));
    update.mockImplementation(() => ({ eq }));
    upload.mockImplementation(async () => {
      calls.push('upload');
      return { error: null };
    });
    remove.mockImplementation(async () => {
      calls.push('remove');
      return { error: null };
    });
    getPublicUrl.mockImplementation((name: string) => ({ data: { publicUrl: BASE + name } }));
  });

  it('renders prefilled values', () => {
    setup();
    expect(screen.getByLabelText('Product Title')).toHaveValue('Tulip Bouquet');
    expect(screen.getByLabelText('Description')).toHaveValue('Soft yarn');
    expect(screen.getByLabelText('Price (AED)')).toHaveValue(120);
    expect(screen.getByAltText('Image 1 (cover)')).toHaveAttribute('src', product.image_url);
    expect(screen.getByLabelText('Price starts from')).not.toBeChecked();
  });

  it('shows an error and makes no update call for an invalid price', async () => {
    const { user, onSaved } = setup();
    await user.clear(screen.getByLabelText('Price (AED)'));
    await user.type(screen.getByLabelText('Price (AED)'), '0');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/price/i);
    expect(update).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('updates with trimmed values and does not upload or delete when the images are unchanged', async () => {
    const { user, onSaved } = setup();
    await user.clear(screen.getByLabelText('Product Title'));
    await user.type(screen.getByLabelText('Product Title'), '  Rose Bouquet  ');
    await user.click(screen.getByLabelText('Price starts from'));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(update).toHaveBeenCalledWith({
      title: 'Rose Bouquet',
      description: 'Soft yarn',
      price_aed: 120,
      price_from: true,
      image_url: `${BASE}old.jpg`,
      extra_image_urls: [],
    });
    expect(eq).toHaveBeenCalledWith('id', 'p1');
    expect(upload).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('replaces the cover: uploads, updates, then deletes the removed file', async () => {
    const { user, onSaved } = setup();
    await user.upload(screen.getByLabelText('Images'), png());
    await user.click(screen.getByRole('button', { name: 'Remove image 1' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(calls).toEqual(['upload', 'update', 'remove']);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ image_url: BASE + upload.mock.calls[0][0], extra_image_urls: [] })
    );
    expect(remove).toHaveBeenCalledWith(['old.jpg']);
  });

  it('saves a new order without deleting anything', async () => {
    const { user, onSaved } = setup({ extra_image_urls: [`${BASE}two.jpg`] });
    await user.click(screen.getByRole('button', { name: 'Move image 2 left' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ image_url: `${BASE}two.jpg`, extra_image_urls: [`${BASE}old.jpg`] })
    );
    expect(remove).not.toHaveBeenCalled();
  });

  it('accepts 5 extra images and refuses a sixth', async () => {
    const { user } = setup();
    const input = screen.getByLabelText('Images');
    await user.upload(input, [1, 2, 3, 4, 5, 6].map((n) => png(`${n}.png`)));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at most 6 images/);
    expect(screen.getAllByRole('img')).toHaveLength(1);

    await user.upload(input, [1, 2, 3, 4, 5].map((n) => png(`${n}.png`)));
    expect(screen.getAllByRole('img')).toHaveLength(6);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(input).toBeDisabled();
  });

  it('refuses to save a product with no images', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Remove image 1' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/at least one image/);
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('refuses an oversized image as soon as it is chosen', async () => {
    const { user } = setup();
    const big = png('big.png');
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 });
    await user.upload(screen.getByLabelText('Images'), big);

    expect(await screen.findByRole('alert')).toHaveTextContent(/too large/i);
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });

  it.each([
    ['the update fails', { data: null, error: { message: 'boom' } }],
    ['no row is updated', { data: [], error: null }],
  ])('removes only the new upload when %s', async (_name, response) => {
    select.mockResolvedValue(response);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { user, onSaved } = setup();
    await user.upload(screen.getByLabelText('Images'), png());
    await user.click(screen.getByRole('button', { name: 'Remove image 1' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't save/i);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith([upload.mock.calls[0][0]]);
    expect(onSaved).not.toHaveBeenCalled();
  });
});
