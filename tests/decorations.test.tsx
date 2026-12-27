import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import StitchDivider from '../components/StitchDivider';
import YarnUnderline from '../components/YarnUnderline';

describe('stitched decorations', () => {
  it('are hidden from screen readers and hold no text', () => {
    for (const decoration of [<StitchDivider key="d" />, <YarnUnderline key="u" />]) {
      const { container, unmount } = render(decoration);
      expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
      expect(container.textContent).toBe('');
      unmount();
    }
  });
});
