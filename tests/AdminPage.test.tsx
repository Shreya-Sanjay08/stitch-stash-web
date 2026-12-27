import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const BASE = 'https://x.supabase.co/storage/v1/object/public/product-images/';

const deleteSelect = vi.fn();
const insert = vi.fn();
const upload = vi.fn();
const remove = vi.fn();

const row = {
  id: 'p1',
  title: 'Tulip Bouquet',
  description: '',
  price_aed: 120,
  price_from: false,
  image_url: `${BASE}cover.jpg`,
  extra_image_urls: [`${BASE}two.jpg`],
  status: 'available',
  created_at: '2024-01-01T00:00:00.000Z',
};

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: () => ({ order: async () => ({ data: [row], error: null }) }),
      delete: () => ({ eq: () => ({ select: deleteSelect }) }),
      insert,
    })),
    storage: {
      from: vi.fn(() => ({
        upload,
        remove,
        getPublicUrl: (name: string) => ({ data: { publicUrl: BASE + name } }),
      })),
    },
  },
}));

import AdminPage from '../app/admin/page';

beforeEach(() => {
  vi.clearAllMocks();
  window.confirm = () => true;
  window.alert = vi.fn();
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
  upload.mockResolvedValue({ error: null });
  remove.mockResolvedValue({ error: null });
  insert.mockResolvedValue({ error: null });
});

async function clickDelete() {
  const user = userEvent.setup();
  render(<AdminPage />);
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
}

async function publish() {
  const user = userEvent.setup();
  const { container } = render(<AdminPage />);
  await user.type(screen.getByPlaceholderText('e.g., Tulip Bouquet'), 'Rose');
  await user.type(screen.getByPlaceholderText('120'), '80');
  await user.click(screen.getByLabelText('Price starts from'));
  await user.upload(container.querySelector<HTMLInputElement>('#add-images')!, [
    new File(['x'], 'a.png', { type: 'image/png' }),
    new File(['x'], 'b.png', { type: 'image/png' }),
  ]);
  await user.click(screen.getByRole('button', { name: 'Publish Creation' }));
}

describe('AdminPage delete', () => {
  it('removes every image of the deleted row', async () => {
    deleteSelect.mockResolvedValue({ data: [row], error: null });
    await clickDelete();
    await waitFor(() => expect(remove).toHaveBeenCalledWith(['cover.jpg', 'two.jpg']));
  });

  it.each([
    ['the delete fails', { data: null, error: { message: 'boom' } }],
    ['no row is deleted', { data: [], error: null }],
  ])('keeps the files when %s', async (_name, response) => {
    deleteSelect.mockResolvedValue(response);
    await clickDelete();
    await waitFor(() => expect(deleteSelect).toHaveBeenCalled());
    expect(remove).not.toHaveBeenCalled();
  });
});

describe('AdminPage add', () => {
  it('saves the first image as the cover and the rest as extras', async () => {
    await publish();
    await waitFor(() => expect(insert).toHaveBeenCalled());
    const [first, second] = upload.mock.calls.map((call) => BASE + call[0]);
    expect(insert).toHaveBeenCalledWith([
      expect.objectContaining({ image_url: first, extra_image_urls: [second], price_from: true }),
    ]);
    expect(remove).not.toHaveBeenCalled();
  });

  it('removes the uploads when the insert fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    insert.mockResolvedValue({ error: { message: 'boom' } });
    await publish();
    await waitFor(() => expect(remove).toHaveBeenCalledWith(upload.mock.calls.map((call) => call[0])));
  });
});
