import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Hero from '../components/Hero';

describe('Hero', () => {
  it('has one headline and one button leading to the products', () => {
    render(<Hero />);
    expect(screen.getByRole('heading', { level: 1, name: 'Handcrafted crochet & fabric pieces' })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '#collection');
  });

  it('tells the story in order: yarn, stitching, your piece', () => {
    render(<Hero />);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Yarn', 'Stitching', 'Your piece']);
  });
});
