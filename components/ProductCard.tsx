'use client';

import { useRef, useState } from 'react';
import { Product } from '../lib/types';
import { INSTAGRAM_DM_URL, buildInquiryMailto } from '../lib/inquiry';
import { cardRotation } from '../lib/cardRotation';
import { productImages } from '../lib/gallery';
import ImageCarousel from './ImageCarousel';
import ImageLightbox from './ImageLightbox';
import PriceLabel from './PriceLabel';

export default function ProductCard({ product }: { product: Product }) {
  const isAvailable = product.status === 'available';
  const rotation = cardRotation(product.id);
  // Shared, so the lightbox opens on the slide showing here and leaves it where it was closed.
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div
      className="stitched h-full bg-white border border-line overflow-hidden flex flex-col group transition-transform duration-300 ease-out [transform:rotate(var(--card-rot))] hover:[transform:rotate(0deg)_translateY(-6px)] motion-reduce:transition-none motion-reduce:hover:[transform:rotate(var(--card-rot))]"
      style={{ ['--card-rot' as string]: `${rotation}deg` }}
    >
      {/* Product Image */}
      <div className="aspect-[4/5] w-full bg-sand relative overflow-hidden">
        <ImageCarousel
          images={productImages(product)}
          title={product.title}
          index={index}
          onIndexChange={setIndex}
          lazyFirst
          imageClassName={`object-cover group-hover:scale-105 motion-reduce:group-hover:scale-100 ${!isAvailable ? 'opacity-60 grayscale' : ''}`}
          trigger={{ label: `View ${product.title} larger`, onClick: () => setOpen(true), ref: triggerRef }}
        />

        {!isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
            <span aria-hidden="true" className="w-[140%] -rotate-12 bg-cocoa text-cream text-xs uppercase tracking-[0.3em] text-center py-2">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="p-6 flex flex-col flex-grow">
        <h3 className="font-display text-xl leading-7 font-medium text-cocoa mb-1 min-h-[3.5rem] line-clamp-2">{product.title}</h3>
        <p className="text-sm leading-5 text-taupe-dark mb-5 min-h-[2.5rem] line-clamp-2 whitespace-pre-line">{product.description}</p>

        <div className="mt-auto">
          <div className="border-t border-line pt-4 mb-4">
            {/* Hang-tag price: pointed end with a hole, and a bit of string */}
            <span className="relative inline-block ml-3">
              <svg aria-hidden="true" width="22" height="14" viewBox="0 0 22 14" fill="none" className="absolute -left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <path d="M1 12 C6 12 6 3 14 7" stroke="#E8690B" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <span className="inline-flex items-center gap-1 bg-blush text-cocoa text-lg pl-6 pr-4 py-1 [clip-path:polygon(14px_0,100%_0,100%_100%,14px_100%,0_50%)]">
                <span aria-hidden="true" className="absolute left-[9px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white" />
                <PriceLabel product={product} />
              </span>
            </span>
          </div>

          {isAvailable ? (
            <div className="card-actions-wrap">
              <div className="card-actions">
                <a
                  href={INSTAGRAM_DM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center min-h-[44px] text-center text-sm whitespace-nowrap bg-cocoa text-cream px-4 rounded-full hover:bg-cocoa/90 transition"
                >
                  Message on Instagram
                </a>
                <a
                  href={buildInquiryMailto(product.title, product.price_aed, product.price_from)}
                  className="inline-flex items-center justify-center min-h-[44px] text-center text-sm whitespace-nowrap border border-cocoa text-cocoa px-4 rounded-full hover:bg-sand transition"
                >
                  Email
                </a>
              </div>
            </div>
          ) : (
            <div className="card-actions-wrap">
              <div className="card-actions">
                <button
                  disabled
                  className="w-full min-h-[44px] text-sm bg-sand text-taupe-dark px-4 rounded-full cursor-not-allowed"
                >
                  Sold Out
                </button>
                {/* holds the second button's line, so cards stay the same height */}
                <span aria-hidden="true" className="card-actions-spacer" />
              </div>
            </div>
          )}
        </div>
      </div>

      <ImageLightbox
        product={product}
        open={open}
        onClose={() => setOpen(false)}
        index={index}
        onIndexChange={setIndex}
        returnFocusRef={triggerRef}
      />
    </div>
  );
}
