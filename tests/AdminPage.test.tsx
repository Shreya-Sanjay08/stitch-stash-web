import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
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
  window.alert = vi.fn();
  window.confirm = vi.fn();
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
  return user;
}

async function confirmDelete() {
  const user = await clickDelete();
  const dialog = await screen.findByRole('alertdialog');
  await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
  return user;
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
    await confirmDelete();
    await waitFor(() => expect(remove).toHaveBeenCalledWith(['cover.jpg', 'two.jpg']));
  });

  it.each([
    ['the delete fails', { data: null, error: { message: 'boom' } }],
    ['no row is deleted', { data: [], error: null }],
  ])('keeps the files when %s', async (_name, response) => {
    deleteSelect.mockResolvedValue(response);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await confirmDelete();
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

describe('AdminPage dialogs', () => {
  it('asks first, with focus on Cancel, and never uses native pop-ups', async () => {
    await clickDelete();
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(dialog).toHaveTextContent('Tulip Bouquet');
    expect(deleteSelect).not.toHaveBeenCalled();
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it('closes on Cancel and on Escape without deleting', async () => {
    const user = await clickDelete();
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(deleteSelect).not.toHaveBeenCalled();
  });

  it('shows a friendly error inside the dialog and keeps it open', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    deleteSelect.mockResolvedValue({ data: null, error: { message: 'Failed to fetch' } });
    await confirmDelete();
    const dialog = await screen.findByRole('alertdialog');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/internet connection/i);
    expect(dialog).not.toHaveTextContent('Failed to fetch');
    expect(window.alert).not.toHaveBeenCalled();
  });

  it('shows a success toast after deleting', async () => {
    deleteSelect.mockResolvedValue({ data: [row], error: null });
    await confirmDelete();
    expect(await screen.findByRole('status')).toHaveTextContent('Deleted "Tulip Bouquet"');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('shows a persistent error toast when adding fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    insert.mockResolvedValue({ error: { message: 'Failed to fetch' } });
    await publish();
    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent(/couldn't add/i);
    expect(window.alert).not.toHaveBeenCalled();
  });
});
