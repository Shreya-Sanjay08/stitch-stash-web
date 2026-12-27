export interface Product {
  id: string;
  title: string;
  description: string;
  price_aed: number; // Changed to lowercase
  image_url: string; // cover and first slide
  extra_image_urls: string[];
  price_from: boolean;
  status: 'available' | 'sold_out';
  created_at: string;
}