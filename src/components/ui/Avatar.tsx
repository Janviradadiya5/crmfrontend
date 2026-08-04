interface AvatarProps {
  src?: string;
  alt?: string;
  fallback?: string;
  className?: string;
}

export function Avatar({ src, alt, fallback = 'U', className = '' }: AvatarProps) {
  return (
    <div className={`w-8 h-8 rounded-full bg-secondary text-white flex items-center justify-center text-sm font-medium ${className}`}>
      {src ? (
        <img src={src} alt={alt} className="w-full h-full rounded-full object-cover" />
      ) : (
        <span>{fallback}</span>
      )}
    </div>
  );
}
