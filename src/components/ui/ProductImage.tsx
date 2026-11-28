import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface ProductImageProps {
  src?: string;
  alt: string;
  className?: string;
}

/** Fixed-aspect product thumbnail that never breaks layout; falls back to an icon tile. */
export function ProductImage({ src, alt, className }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <div className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-muted', className ?? 'h-10 w-10')}>
      {src && !failed ? (
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <Package className="h-1/2 w-1/2 text-fg-muted" aria-label={alt} />
      )}
    </div>
  );
}
