import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Home from '../app/page';

const products = Array.from({ length: 9 }, (_, i) => ({
  id: `p${i}`,
  title: `Piece ${i + 1}`,
  description: 'A handmade piece',
  price_aed: 50,
  image_url: 'https://example.com/a.jpg',
  extra_image_urls: [],
  price_from: false,
  status: 'available',
  created_at: '2024-01-01T00:00:00.000Z',
}));

vi.mock('../lib/supabaseClient', () => ({
  supabase: { from: () => ({ select: () => ({ order: async () => ({ data: products, error: null }) }) }) },
}));
// Purely decorative, and they need browser layout APIs.
vi.mock('../components/PeekingPieces', () => ({ default: () => null }));
vi.mock('../components/YarnThread', () => ({ default: () => null }));

// jsdom has no matchMedia; answer as a visitor who prefers no motion, so nothing is hidden for reveal.
window.matchMedia = ((query: string) => ({ matches: query.includes('reduce') })) as typeof window.matchMedia;

const cardTitles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);

describe('Home page', () => {
  it('puts the intro line and products first, then testimonials, story and footer', async () => {
    const { container } = render(<Home />);
    await screen.findByText('9 pieces found');
    const ids = Array.from(container.querySelectorAll('#intro, #collection, #testimonials, #story, #contact')).map((el) => el.id);
    expect(ids).toEqual(['intro', 'collection', 'testimonials', 'story', 'contact']);
  });

  it('shows the availability note without claiming everything is made to order', async () => {
    render(<Home />);
    expect(
      screen.getByText('Handmade in the UAE. Message us on Instagram or email to ask about availability and custom orders.')
    ).toBeInTheDocument();
    await screen.findByText('9 pieces found');
  });

  it('shows every product', async () => {
    render(<Home />);
    await screen.findByText('9 pieces found');
    expect(cardTitles()).toEqual(products.map((p) => p.title));
  });

  it('filters the products by search', async () => {
    const user = userEvent.setup();
    render(<Home />);
    await screen.findByText('9 pieces found');
    await user.type(screen.getByLabelText('Search handmade creations'), 'Piece 7');
    expect(screen.getByText('1 pieces found')).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Piece 7']);
  });
});
