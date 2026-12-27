import { describe, expect, it } from 'vitest';
import { cardRotation } from '../lib/cardRotation';

describe('cardRotation', () => {
  const angles = Array.from({ length: 500 }, (_, i) => cardRotation(`product-${i}`));

  it('tilts no more than half a degree either way', () => {
    expect(Math.max(...angles.map(Math.abs))).toBeLessThanOrEqual(0.5);
  });

  it('varies between cards and is stable for one card', () => {
    expect(new Set(angles).size).toBeGreaterThan(10);
    expect(cardRotation('abc')).toBe(cardRotation('abc'));
  });
});
