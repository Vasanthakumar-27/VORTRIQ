/**
 * VortLoader — VORTRIQ branded loading indicator.
 * Four orange squares in a rotating diamond pattern.
 *
 * size="sm"  — inline button use (~16px bounding box)
 * size="md"  — section/card loading  (32px bounding box)
 * size="lg"  — full-page center loading (40px bounding box)
 */

interface VortLoaderProps {
  size?: 'sm' | 'md' | 'lg';
}

export function VortLoader({ size = 'md' }: VortLoaderProps) {
  if (size === 'sm') {
    return (
      <div
        className="relative transform rotate-45 shrink-0"
        style={{ width: 16, height: 16 }}
      >
        <div className="absolute bg-orange-500 animate-ping" style={{ width: 6, height: 6, top: 0, left: 0, animationDuration: '1.2s' }} />
        <div className="absolute bg-orange-500 animate-ping" style={{ width: 6, height: 6, top: 0, right: 0, animationDuration: '1.2s', animationDelay: '0.15s' }} />
        <div className="absolute bg-orange-500 animate-ping" style={{ width: 6, height: 6, bottom: 0, right: 0, animationDuration: '1.2s', animationDelay: '0.3s' }} />
        <div className="absolute bg-orange-500 animate-ping" style={{ width: 6, height: 6, bottom: 0, left: 0, animationDuration: '1.2s', animationDelay: '0.45s' }} />
      </div>
    );
  }

  if (size === 'lg') {
    return (
      <div
        className="relative transform rotate-45 shrink-0"
        style={{ width: 40, height: 40 }}
      >
        <div className="absolute bg-orange-600 animate-ping" style={{ width: 17, height: 17, top: 0, left: 0, animationDuration: '1.2s' }} />
        <div className="absolute bg-orange-600 animate-ping" style={{ width: 17, height: 17, top: 0, right: 0, animationDuration: '1.2s', animationDelay: '0.15s' }} />
        <div className="absolute bg-orange-600 animate-ping" style={{ width: 17, height: 17, bottom: 0, right: 0, animationDuration: '1.2s', animationDelay: '0.3s' }} />
        <div className="absolute bg-orange-600 animate-ping" style={{ width: 17, height: 17, bottom: 0, left: 0, animationDuration: '1.2s', animationDelay: '0.45s' }} />
      </div>
    );
  }

  // md (default) — matches the user-provided code exactly
  return (
    <div className="w-8 h-8 relative transform rotate-45 shrink-0">
      <div className="absolute bg-orange-600 w-3.5 h-3.5 animate-ping" style={{ top: 0, left: 0, animationDuration: '1.2s' }} />
      <div className="absolute bg-orange-600 w-3.5 h-3.5 animate-ping" style={{ top: 0, right: 0, animationDuration: '1.2s', animationDelay: '0.15s' }} />
      <div className="absolute bg-orange-600 w-3.5 h-3.5 animate-ping" style={{ bottom: 0, right: 0, animationDuration: '1.2s', animationDelay: '0.3s' }} />
      <div className="absolute bg-orange-600 w-3.5 h-3.5 animate-ping" style={{ bottom: 0, left: 0, animationDuration: '1.2s', animationDelay: '0.45s' }} />
    </div>
  );
}
