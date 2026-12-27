'use client';

import { useRef } from 'react';

const SWIPE_DISTANCE = 40;

interface ImageCarouselProps {
  images: string[];
  title: string;
  index: number;
  onIndexChange: (index: number) => void;
  imageClassName: string;
  /** Load the first image lazily too. Later images never load before they are viewed. */
  lazyFirst?: boolean;
  /** When given, the image itself is a button. */
  trigger?: { label: string; onClick: () => void; ref: React.Ref<HTMLButtonElement> };
}

const arrowButton =
  'absolute top-1/2 -translate-y-1/2 z-10 w-11 h-11 inline-flex items-center justify-center rounded-full bg-white/90 border border-line text-cocoa hover:bg-sand transition motion-reduce:transition-none';

/** One product's images. With a single image there are no controls at all. */
export default function ImageCarousel({ images, title, index, onIndexChange, imageClassName, lazyFirst, trigger }: ImageCarouselProps) {
  const count = images.length;
  const many = count > 1;
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  // An image is mounted once it has been shown, then kept so it fades in and out.
  const seen = useRef(new Set([0]));
  seen.current.add(index);

  const go = (next: number) => onIndexChange((next + count) % count);

  const slides = images.map((url, i) =>
    seen.current.has(i) ? (
      <img
        key={`${i}-${url}`}
        src={url}
        alt={i !== index ? '' : many ? `${title} (photo ${i + 1} of ${count})` : title}
        aria-hidden={i !== index || undefined}
        loading={i > 0 || lazyFirst ? 'lazy' : undefined}
        decoding="async"
        draggable={false}
        className={`absolute inset-0 w-full h-full transition duration-500 ease-out motion-reduce:transition-none ${imageClassName} ${i === index ? '' : '!opacity-0'}`}
      />
    ) : null
  );

  return (
    <div
      className={`relative w-full h-full ${many ? '[touch-action:pan-y_pinch-zoom]' : ''}`}
      onKeyDown={(e) => {
        swiped.current = false;
        if (!many || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        e.preventDefault();
        go(index + (e.key === 'ArrowLeft' ? -1 : 1));
      }}
      onPointerDown={() => {
        swiped.current = false;
      }}
      onTouchStart={(e) => {
        const touch = e.touches[0];
        touchStart.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!many || !start) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy)) return;
        swiped.current = true;
        go(index + (dx < 0 ? 1 : -1));
      }}
      // A swipe must not also count as a tap on the image.
      onClickCapture={(e) => {
        if (!swiped.current) return;
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {trigger ? (
        <button
          ref={trigger.ref}
          type="button"
          onClick={trigger.onClick}
          aria-label={trigger.label}
          aria-haspopup="dialog"
          className="absolute inset-0 w-full h-full cursor-zoom-in"
        >
          {slides}
        </button>
      ) : (
        slides
      )}

      {many && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className={`${arrowButton} left-2`}>
            <span aria-hidden="true" className="text-xl leading-none">‹</span>
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className={`${arrowButton} right-2`}>
            <span aria-hidden="true" className="text-xl leading-none">›</span>
          </button>

          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-10 flex">
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-5 rounded-full bg-cream/85" />
            {images.map((url, i) => (
              <button
                key={`${i}-${url}`}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show photo ${i + 1} of ${count}`}
                aria-current={i === index ? 'true' : undefined}
                className="relative w-6 h-11 inline-flex items-center justify-center"
              >
                <span aria-hidden="true" className={`w-2 h-2 rounded-full ${i === index ? 'bg-cocoa' : 'bg-cocoa/30'}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
