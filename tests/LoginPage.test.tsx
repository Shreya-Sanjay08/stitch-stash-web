import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '../app/login/page';

const { signIn } = vi.hoisted(() => ({ signIn: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('../lib/supabaseClient', () => ({ supabase: { auth: { signInWithPassword: signIn } } }));

describe('LoginPage password toggle', () => {
  it('starts hidden, shows the password, then hides it again without submitting', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);
    const password = screen.getByLabelText('Password');

    // Fill both fields, so required-field validation cannot be what blocks a submit.
    await user.type(screen.getByPlaceholderText('you@example.com'), 'owner@example.com');
    await user.type(password, 'secret123');

    expect(password).toHaveAttribute('type', 'password');
    const show = screen.getByRole('button', { name: 'Show password' });
    expect(show).toHaveAttribute('type', 'button');
    expect(show).toHaveAttribute('aria-pressed', 'false');

    await user.click(show);
    expect(password).toHaveAttribute('type', 'text');
    const hide = screen.getByRole('button', { name: 'Hide password' });
    expect(hide).toHaveAttribute('aria-pressed', 'true');

    await user.click(hide);
    expect(password).toHaveAttribute('type', 'password');
    expect(password).toHaveValue('secret123');
    expect(signIn).not.toHaveBeenCalled();
  });
});
