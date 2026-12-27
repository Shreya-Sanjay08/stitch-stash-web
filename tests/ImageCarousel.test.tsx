import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductCard from '../components/ProductCard';
import type { Product } from '../lib/types';

// jsdom does not implement the dialog methods, so provide minimal versions.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

const product: Product = {
  id: '1',
  title: 'Tulip',
  description: '',
  price_aed: 120,
  price_from: false,
  image_url: 'https://example.com/1.jpg',
  extra_image_urls: ['https://example.com/2.jpg', 'https://example.com/3.jpg'],
  status: 'available',
  created_at: '2024-01-01T00:00:00.000Z',
};

const shown = (n: number) => `Tulip (photo ${n} of 3)`;
const next = () => screen.getByRole('button', { name: 'Next photo' });
const previous = () => screen.getByRole('button', { name: 'Previous photo' });
const trigger = () => screen.getByRole('button', { name: 'View Tulip larger' });
const carousel = () => trigger().parentElement!;

function swipe(from: [number, number], to: [number, number]) {
  fireEvent.touchStart(carousel(), { touches: [{ clientX: from[0], clientY: from[1] }] });
  fireEvent.touchEnd(carousel(), { changedTouches: [{ clientX: to[0], clientY: to[1] }] });
}

describe('product image carousel', () => {
  it('has no arrows or dots for a single image, and arrow keys do nothing', async () => {
    render(<ProductCard product={{ ...product, extra_image_urls: [] }} />);
    expect(screen.queryByRole('button', { name: /photo/ })).toBeNull();
    trigger().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('img', { name: 'Tulip' })).toHaveAttribute('src', product.image_url);
  });

  it('starts on the cover and loads later images only when viewed, lazily', async () => {
    const { container } = render(<ProductCard product={product} />);
    expect(screen.getByRole('img', { name: shown(1) })).toHaveAttribute('src', product.image_url);
    expect(container.querySelectorAll('img')).toHaveLength(1);

    await userEvent.click(next());
    expect(container.querySelectorAll('img')).toHaveLength(2);
    expect(screen.getByRole('img', { name: shown(2) })).toHaveAttribute('loading', 'lazy');
  });

  it('wraps around in both directions', async () => {
    render(<ProductCard product={product} />);
    await userEvent.click(previous());
    expect(screen.getByRole('img', { name: shown(3) })).toBeInTheDocument();
    await userEvent.click(next());
    expect(screen.getByRole('img', { name: shown(1) })).toBeInTheDocument();
  });

  it('jumps with the dots and marks the current one', async () => {
    render(<ProductCard product={product} />);
    const third = screen.getByRole('button', { name: 'Show photo 3 of 3' });
    await userEvent.click(third);
    expect(screen.getByRole('img', { name: shown(3) })).toBeInTheDocument();
    expect(third).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Show photo 1 of 3' })).not.toHaveAttribute('aria-current');
  });

  it('moves with the left and right arrow keys while focused', async () => {
    render(<ProductCard product={product} />);
    trigger().focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('img', { name: shown(3) })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('img', { name: shown(2) })).toBeInTheDocument();
  });

  it('swipes sideways without opening the lightbox, and ignores vertical scrolls', () => {
    render(<ProductCard product={product} />);
    swipe([200, 100], [100, 110]);
    expect(screen.getByRole('img', { name: shown(2) })).toBeInTheDocument();
    fireEvent.click(trigger());
    expect(screen.queryByRole('dialog')).toBeNull();

    swipe([100, 300], [50, 100]);
    expect(screen.getByRole('img', { name: shown(2) })).toBeInTheDocument();
    swipe([100, 100], [200, 100]);
    expect(screen.getByRole('img', { name: shown(1) })).toBeInTheDocument();
  });

  it('opens the lightbox on the current slide and keeps the two in step', async () => {
    render(<ProductCard product={product} />);
    await userEvent.click(next());
    await userEvent.click(trigger());

    const dialog = screen.getByRole('dialog', { name: 'Tulip' });
    expect(within(dialog).getByRole('img', { name: shown(2) })).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Next photo' }));
    expect(within(dialog).getByRole('img', { name: shown(3) })).toBeInTheDocument();

    // One key press moves one slide, on an arrow button or elsewhere in the dialog.
    await userEvent.keyboard('{ArrowRight}');
    expect(within(dialog).getByRole('img', { name: shown(1) })).toBeInTheDocument();
    within(dialog).getByRole('button', { name: 'Close' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(within(dialog).getByRole('img', { name: shown(3) })).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('img', { name: shown(3) })).toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it('keeps the Sold Out overlay with several images', () => {
    render(<ProductCard product={{ ...product, status: 'sold_out' }} />);
    expect(screen.getAllByText('Sold Out').length).toBeGreaterThan(1);
    expect(next()).toBeInTheDocument();
  });

  it('shows "From AED X" and says so in the email', () => {
    render(<ProductCard product={{ ...product, price_from: true }} />);
    expect(screen.getByText('From AED').parentElement).toHaveTextContent('From AED120');
    const email = screen.getByRole('link', { name: 'Email' }).getAttribute('href')!;
    expect(decodeURIComponent(email)).toContain('listed from AED 120.');
  });
});
