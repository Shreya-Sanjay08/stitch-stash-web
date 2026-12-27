import { describe, expect, it } from 'vitest';
import { friendlyError } from '../lib/friendlyError';

describe('friendlyError', () => {
  it('explains network failures', () => {
    expect(friendlyError('add this creation', new TypeError('Failed to fetch'))).toMatch(/internet connection/);
  });
  it('hides raw messages otherwise', () => {
    const text = friendlyError('delete this creation', { message: 'violates row-level security' });
    expect(text).toBe("Couldn't delete this creation. Please try again.");
  });
  it('copes with non-errors', () => {
    expect(friendlyError('update the status', null)).toMatch(/try again/);
  });
});
