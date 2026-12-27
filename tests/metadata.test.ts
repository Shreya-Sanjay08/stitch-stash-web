import { describe, expect, it, vi } from 'vitest';
import { metadata } from '../app/layout';

// next/font only works inside a Next build.
vi.mock('next/font/google', () => {
  const font = () => ({ variable: '' });
  return { Fraunces: font, Caveat: font, Jost: font };
});

describe('site metadata', () => {
  it('says handmade, and does not claim everything is made to order', () => {
    for (const { description } of [metadata, metadata.openGraph, metadata.twitter]) {
      expect(description).toContain('handmade in the UAE');
      expect(description).not.toMatch(/made[- ]to[- ]order/i);
    }
  });
});
