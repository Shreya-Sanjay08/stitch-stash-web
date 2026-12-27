'use client';

import { useEffect, useRef } from 'react';
import { INSTAGRAM_DM_URL, buildInquiryMailto } from '../lib/inquiry';
import { productImages } from '../lib/gallery';
import type { Product } from '../lib/types';
import ImageCarousel from './ImageCarousel';
import PriceLabel from './PriceLabel';

interface ImageLightboxProps {
  product: Product;
  open: boolean;
  onClose: () => void;
  index: number;
  onIndexChange: (index: number) => void;
  /** Gets focus back when the dialog closes. */
  returnFocusRef: React.RefObject<HTMLElement | null>;
}

/** A larger view of a product's images in a native <dialog>. */
export default function ImageLightbox({ product, open, onClose, index, onIndexChange, returnFocusRef }: ImageLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isAvailable = product.status === 'available';
  const images = productImages(product);

  // Open and close the native dialog to match state.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Lock body scroll while open, and put focus back on the trigger when it closes.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const trigger = returnFocusRef.current;
    return () => {
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [open, returnFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={product.title}
      onClose={onClose}
      onCancel={onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
        // Arrow keys work wherever focus is in the dialog. The carousel handles its own.
        if (!e.defaultPrevented && images.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          onIndexChange((index + (e.key === 'ArrowLeft' ? -1 : 1) + images.length) % images.length);
        }
      }}
      // Clicks on the backdrop land on the dialog element itself.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="p-0 bg-transparent backdrop:bg-cocoa/70 max-w-[min(92vw,56rem)] w-full overflow-visible"
    >
      {open && (
        <div className="stitched relative bg-cream border border-line rounded-sm">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-2 right-2 z-10 w-11 h-11 inline-flex items-center justify-center rounded-full bg-white border border-line text-cocoa hover:bg-sand transition"
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>

          <div className="p-5 md:p-8 grid md:grid-cols-2 gap-6 max-h-[90vh] overflow-y-auto">
          <div className="w-full aspect-[4/5] max-h-[70vh] bg-sand rounded-sm overflow-hidden">
            <ImageCarousel
              images={images}
              title={product.title}
              index={index}
              onIndexChange={onIndexChange}
              imageClassName="object-contain"
            />
          </div>

          <div className="flex flex-col justify-center">
            <h3 className="font-display text-3xl font-medium text-cocoa mb-2">{product.title}</h3>
            {product.description && <p className="text-sm text-taupe-dark mb-5 whitespace-pre-line">{product.description}</p>}
            <p className="text-xl text-cocoa mb-6">
              <PriceLabel product={product} />
            </p>

            {isAvailable && (
              <div className="card-actions-wrap">
                <div className="card-actions">
                  <a
                    href={INSTAGRAM_DM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-h-[44px] text-sm whitespace-nowrap bg-cocoa text-cream px-4 rounded-full hover:bg-cocoa/90 transition"
                  >
                    Message on Instagram
                  </a>
                  <a
                    href={buildInquiryMailto(product.title, product.price_aed, product.price_from)}
                    className="inline-flex items-center justify-center min-h-[44px] text-sm whitespace-nowrap border border-cocoa text-cocoa px-4 rounded-full hover:bg-sand transition"
                  >
                    Email
                  </a>
                </div>
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
