'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Product } from '../lib/types';
import TestimonialCarousel from '../components/TestimonialCarousel';
import ProductCard from '../components/ProductCard';
import LoadError from '../components/LoadError';
import Reveal from '../components/Reveal';
import PeekingPieces from '../components/PeekingPieces';
import YarnThread from '../components/YarnThread';
import SiteHeader from '../components/SiteHeader';
import Hero from '../components/Hero';
import StitchDivider from '../components/StitchDivider';
import YarnUnderline from '../components/YarnUnderline';
import { INSTAGRAM_PROFILE_URL, CONTACT_EMAIL } from '../lib/inquiry';
import { INTRO_LINE, INTRO_PARAGRAPHS, ORDER_NOTE } from '../lib/content';

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setProducts(data);
    } catch (error) {
      console.error('Error fetching products:', error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setLoadError(false);
    setLoading(true);
    fetchProducts();
  };

  // Filter products based on search query and category
  const filteredProducts = products.filter((product) => {
    const matchesSearch = 
      product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    // For now, we match all if 'all' is selected, or you can expand categories later
    const matchesCategory = selectedCategory === 'all' || product.status === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="relative overflow-x-clip min-h-screen bg-cream text-cocoa flex flex-col justify-between font-sans">
      {/* Decorations sit between the page background and the content (z-[2]) */}
      <YarnThread />
      <PeekingPieces />

      
      <SiteHeader />

      <Hero />

      <StitchDivider />

      {/* Intro line */}
      <p id="intro" className="relative z-[2] max-w-2xl mx-auto px-6 pt-10 text-center font-display text-xl md:text-2xl leading-relaxed text-cocoa">
        {INTRO_LINE}
      </p>

      {/* Main Content Container */}
      <main className="relative z-[2] px-6 py-12 md:px-12 md:py-16 max-w-6xl mx-auto w-full flex-grow">

        {/* Collection */}
        <section id="collection" className="scroll-mt-20">
          <Reveal className="text-center mb-12">
            <h2 className="font-display text-4xl md:text-5xl font-medium text-cocoa">The Collection</h2>
            <YarnUnderline className="mx-auto mb-4" />
            <p className="text-sm text-taupe-dark max-w-md mx-auto">
              {ORDER_NOTE}
            </p>
          </Reveal>

          {/* Search & Filter Bar */}
          <div className="mb-10 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="w-full md:w-96">
              <input 
                type="text"
                placeholder="Search handmade creations..."
                aria-label="Search handmade creations"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-full border border-line bg-white text-cocoa placeholder:text-taupe-dark text-sm focus:outline-none focus:border-brand-olive"
              />
            </div>

            <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
              <button 
                onClick={() => setSelectedCategory('all')}
                className={`min-h-[44px] px-5 rounded-full text-xs uppercase tracking-widest transition whitespace-nowrap ${selectedCategory === 'all' ? 'bg-cocoa text-cream border border-cocoa' : 'bg-transparent text-cocoa border border-line hover:border-cocoa'}`}
              >
                All Creations
              </button>
              <button 
                onClick={() => setSelectedCategory('available')}
                className={`min-h-[44px] px-5 rounded-full text-xs uppercase tracking-widest transition whitespace-nowrap ${selectedCategory === 'available' ? 'bg-cocoa text-cream border border-cocoa' : 'bg-transparent text-cocoa border border-line hover:border-cocoa'}`}
              >
                Available Now
              </button>
            </div>
          </div>

          {/* Product Grid */}
          <div className="flex justify-end items-center mb-6">
            <span className="text-sm text-taupe-dark">{filteredProducts.length} pieces found</span>
          </div>
          
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white rounded-sm h-96 animate-pulse border border-line" />
              ))}
            </div>
          ) : loadError ? (
            <LoadError onRetry={handleRetry} />
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {filteredProducts.map((product, index) => (
                <Reveal key={product.id} delay={(index % 3) * 100} className="h-full">
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="col-span-full bg-white p-12 rounded-sm border border-line text-center">
              <span className="text-3xl mb-2 block">🧶</span>
              <p className="font-display text-2xl text-cocoa">No creations match your search.</p>
              <p className="text-sm text-taupe-dark mt-1">Try searching for something else or check back soon!</p>
            </div>
          )}
        </section>

        {/* Testimonial Carousel */}
        <section id="testimonials" className="mt-20">
          <h2 className="font-display text-3xl md:text-4xl font-medium text-cocoa text-center">
            Loved by our customers
          </h2>
          <YarnUnderline className="mx-auto mb-8" />
          <TestimonialCarousel />
        </section>

      </main>

      <StitchDivider />

      {/* Story */}
      <section id="story" className="scroll-mt-16 relative px-6 py-16 md:py-24">
        <Reveal className="relative z-[2] max-w-2xl mx-auto text-left md:text-center">
          <h2 className="text-xs uppercase tracking-[0.3em] text-brand-olive-dark">Welcome</h2>
          <YarnUnderline className="md:mx-auto mb-8" />
          {INTRO_PARAGRAPHS.map((paragraph, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? 'font-display font-normal text-[1.375rem] md:text-[1.75rem] leading-[1.5] text-cocoa mb-8'
                  : 'text-base leading-loose text-cocoa mb-6 last:mb-0'
              }
            >
              {paragraph}
            </p>
          ))}
        </Reveal>
      </section>

      {/* Footer */}
      <footer id="contact" className="scroll-mt-16 relative bg-sand border-t border-line py-12 px-6 text-center">
        <div className="relative z-[2] max-w-6xl mx-auto flex flex-col items-center gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-4">
            <span className="font-display text-2xl font-medium text-cocoa">Stitch Stash</span>
            <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-line" />
            <span className="text-xs uppercase tracking-[0.3em] text-brand-olive-dark">Traditional Handicraft Works</span>
          </div>
          <div className="flex gap-8 text-xs uppercase tracking-widest">
            <a href={INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] text-cocoa hover:text-brand-olive-dark transition">
              Instagram
            </a>
            <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center min-h-[44px] text-cocoa hover:text-brand-olive-dark transition">
              Email
            </a>
          </div>
          <p className="text-xs text-taupe-dark">© {new Date().getFullYear()} Stitch Stash. All rights reserved. Crafted with patience and yarn.</p>
        </div>
      </footer>

    </div>
  );
}