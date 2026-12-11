import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface CampusImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function CampusImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: CampusImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE5] border border-[#E2DDD3] text-[#5C5953] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-8 h-8 mb-2 text-[#7A1C24]" strokeWidth={1.5} />
        <p className="font-serif text-sm font-medium text-[#161614]">
          {fallbackTitle}
        </p>
        <p className="text-xs text-[#6B675F] mt-1">Andhra University Campus</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
