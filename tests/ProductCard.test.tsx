import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import ProductCard from '../components/ProductCard';
import { INSTAGRAM_DM_URL, buildInquiryMailto } from '../lib/inquiry';
import type { Product } from '../lib/types';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '1',
    title: 'Tulip Bouquet',
    description: 'A handmade crochet bouquet',
    price_aed: 120,
    image_url: 'https://example.com/tulip.jpg',
    status: 'available',
    extra_image_urls: [],
    price_from: false,
    created_at: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ProductCard', () => {
  it('shows both inquiry links with correct hrefs when available', () => {
    const product = makeProduct({ status: 'available' });
    render(<ProductCard product={product} />);

    const instagramLink = screen.getByRole('link', { name: 'Message on Instagram' });
    expect(instagramLink).toHaveAttribute('href', INSTAGRAM_DM_URL);

    const emailLink = screen.getByRole('link', { name: 'Email' });
    expect(emailLink).toHaveAttribute('href', buildInquiryMailto(product.title, product.price_aed));

    // The image trigger is a button now, so check specifically that there is no "Sold Out" button.
    expect(screen.queryByRole('button', { name: 'Sold Out' })).toBeNull();
  });

  it('shows a disabled button and no inquiry links when sold_out', () => {
    const product = makeProduct({ status: 'sold_out' });
    render(<ProductCard product={product} />);

    const button = screen.getByRole('button', { name: 'Sold Out' });
    expect(button).toBeDisabled();

    expect(screen.queryByRole('link', { name: 'Message on Instagram' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Email' })).toBeNull();
  });

  it('keeps the same button area whether available or sold out', () => {
    for (const status of ['available', 'sold_out'] as const) {
      const { container, unmount } = render(<ProductCard product={makeProduct({ status })} />);
      expect(container.querySelector('.card-actions-wrap > .card-actions')?.children).toHaveLength(2);
      unmount();
    }
  });
});
