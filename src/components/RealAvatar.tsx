import React, { useState, useEffect } from 'react';
import { User, Wrench } from 'lucide-react';

interface RealAvatarProps {
  src: string;
  alt: string;
  fallbackType?: 'craftsman' | 'customer';
  className?: string;
}

export const RealAvatar: React.FC<RealAvatarProps> = ({
  src,
  alt,
  fallbackType = 'craftsman',
  className = 'w-11 h-11 rounded-full object-cover shrink-0'
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`${className} flex items-center justify-center ${
          fallbackType === 'customer'
            ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
            : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
        }`}
        aria-label={alt}
      >
        {fallbackType === 'customer' ? (
          <User className="w-1/2 h-1/2" />
        ) : (
          <Wrench className="w-1/2 h-1/2" />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
