import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import SiteFooter from '../components/SiteFooter';
import { CONTACT_EMAIL, INSTAGRAM_PROFILE_URL } from '../lib/inquiry';

describe('SiteFooter', () => {
  it('is the contact target and states the maker facts', () => {
    const { container } = render(<SiteFooter />);
    expect(container.querySelector('footer')).toHaveAttribute('id', 'contact');
    for (const text of [
      'Handmade in the UAE',
      '10+ years of artisan experience',
      '1,000+ custom pieces',
      'Order directly with the maker',
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('links to Instagram and email', () => {
    render(<SiteFooter />);
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', INSTAGRAM_PROFILE_URL);
    expect(screen.getByRole('link', { name: 'Email' })).toHaveAttribute('href', `mailto:${CONTACT_EMAIL}`);
  });
});
