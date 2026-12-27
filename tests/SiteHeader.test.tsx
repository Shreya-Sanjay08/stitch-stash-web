import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SiteHeader from '../components/SiteHeader';

const menuButton = () => screen.getByRole('button', { name: /menu|close/i });
const mobileMenu = () => document.getElementById('mobile-menu') as HTMLElement;

describe('SiteHeader', () => {
  it('links to the shop, story and contact sections', () => {
    render(<SiteHeader />);
    for (const [name, href] of [['Shop', '#collection'], ['Story', '#story'], ['Contact', '#contact']]) {
      expect(screen.getAllByRole('link', { name })[0]).toHaveAttribute('href', href);
    }
  });

  it('opens and closes the phone menu', async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);
    expect(mobileMenu()).not.toBeVisible();
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');

    await user.click(menuButton());
    expect(mobileMenu()).toBeVisible();
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');

    await user.click(menuButton());
    expect(mobileMenu()).not.toBeVisible();
  });

  it('closes when a menu link is chosen', async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);
    await user.click(menuButton());
    await user.click(within(mobileMenu()).getByRole('link', { name: 'Story' }));
    expect(mobileMenu()).not.toBeVisible();
  });

  it('closes on Escape and returns focus to the menu button', async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);
    await user.click(menuButton());
    await user.tab();
    await user.keyboard('{Escape}');
    expect(mobileMenu()).not.toBeVisible();
    expect(menuButton()).toHaveFocus();
  });
});
