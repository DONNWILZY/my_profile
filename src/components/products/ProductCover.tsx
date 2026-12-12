//src\components\ProductCover.tsx

import {Download, Headphones, Sun} from 'lucide-react';
import type {Product} from './productCatalog';

const icons = {digital: Download, gadget: Headphones, solar: Sun};

type Props = {
  product: Product;
  /** Overrides product.images[0], e.g. for the selected gallery image. */
  image?: string;
  /** Pass alt text when the image is meaningful on its own (gallery). Leave empty inside linked cards. */
  alt?: string;
  /** Use for the single above-the-fold image on a page (the likely LCP image). */
  priority?: boolean;
  className?: string;
};

/** Product photo, or a branded cover when no photo has been added yet. */
export default function ProductCover({product, image, alt = '', priority = false, className = ''}: Props) {
  const src = image ?? product.images[0];
  const Icon = icons[product.kind];
  const labelled = Boolean(alt);

  return <div
    className={`shop-cover shop-cover-${product.kind} ${className}`}
    role={labelled && !src ? 'img' : undefined}
    aria-label={labelled && !src ? alt : undefined}
    aria-hidden={labelled ? undefined : true}
  >
    {src
      // Priority image: fetchpriority="high", never lazy. Everything else: lazy only.
      ? <img src={src} alt={alt} width={800} height={720} {...(priority ? {fetchPriority: 'high' as const} : {loading: 'lazy' as const})}/>
      : <div className="shop-cover-art"><Icon aria-hidden="true"/><span>{product.format ?? product.category}</span></div>}
  </div>;
}
