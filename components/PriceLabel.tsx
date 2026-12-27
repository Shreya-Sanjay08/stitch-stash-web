import type { Product } from '../lib/types';

/** "120 AED", or "From AED 120" for products with size or finish options. */
export default function PriceLabel({ product }: { product: Pick<Product, 'price_aed' | 'price_from'> }) {
  if (product.price_from) {
    return (
      <span className="whitespace-nowrap">
        <span className="text-xs tracking-widest mr-1">From AED</span>
        {product.price_aed}
      </span>
    );
  }
  return (
    <span>
      {product.price_aed}
      <span className="text-xs tracking-widest ml-1">AED</span>
    </span>
  );
}
