'use client';

import React, { useRef, useState, useEffect, useId } from 'react';

export interface GooeyNavItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface GooeyNavProps {
  items: GooeyNavItem[];
  /** Index of the persistently-active item. Omit for hover-only blob. */
  activeIndex?: number;
  className?: string;
  /** Tailwind classes for the sliding blob background. */
  blobClassName?: string;
  /** Called when an item is entered (index) or left (null). */
  onItemHover?: (index: number | null) => void;
}

export default function GooeyNav({
  items,
  activeIndex,
  className = '',
  blobClassName = 'bg-primary-400/60',
  onItemHover,
}: GooeyNavProps) {
  const uid = useId();
  // sanitise the React useId colon characters so the CSS filter id is valid
  const filterId = `gooey-${uid.replace(/:/g, '')}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [blob, setBlob] = useState({ left: 0, width: 0, visible: false });

  const targetIndex = hoveredIdx !== null ? hoveredIdx : (activeIndex ?? -1);

  const measureBlob = (index: number) => {
    const el = itemRefs.current[index];
    const container = containerRef.current;
    if (!el || !container) return;
    const er = el.getBoundingClientRect();
    const cr = container.getBoundingClientRect();
    setBlob({ left: er.left - cr.left, width: er.width, visible: true });
  };

  // Update blob position whenever the target item changes
  useEffect(() => {
    if (targetIndex < 0) {
      setBlob((b) => ({ ...b, visible: false }));
      return;
    }
    measureBlob(targetIndex);
  }, [targetIndex]);

  // Set initial blob position after first render
  useEffect(() => {
    if (activeIndex == null || activeIndex < 0) return;
    const timer = setTimeout(() => measureBlob(activeIndex), 50);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={containerRef} className={`relative flex items-center ${className}`}>
      {/*
        The hidden SVG defines the "gooey" filter.
        feGaussianBlur blurs overlapping blobs; feColorMatrix's high-contrast
        alpha ramp snaps the blurred alpha to 0 or 1, creating a liquid merge.
      */}
      <svg style={{ display: 'none', position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id={filterId} x="-20%" y="-60%" width="140%" height="220%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -10"
            />
          </filter>
        </defs>
      </svg>

      {/*
        Background blob layer — this div gets the gooey filter applied.
        It is absolutely positioned so it doesn't affect the flex layout of
        the buttons. overflow-hidden clips blur artefacts beyond the nav bounds.
      */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{ filter: `url(#${filterId})` }}
      >
        <div
          className={`absolute top-1 bottom-1 rounded-full ${blobClassName}`}
          style={{
            left: blob.left,
            width: blob.width,
            opacity: blob.visible ? 1 : 0,
            transition:
              'left 0.35s cubic-bezier(.4,0,.2,1), width 0.35s cubic-bezier(.4,0,.2,1), opacity 0.2s ease',
          }}
        />
      </div>

      {/* Nav labels — rendered above the filtered layer, unaffected by the filter */}
      {items.map((item, i) => (
        <button
          key={i}
          ref={(el) => { itemRefs.current[i] = el; }}
          type="button"
          onClick={() => item.onClick?.()}
          onMouseEnter={() => { setHoveredIdx(i); onItemHover?.(i); }}
          onMouseLeave={() => { setHoveredIdx(null); onItemHover?.(null); }}
          className="relative z-10 px-4 py-2 text-sm font-medium text-beige-200 hover:text-beige-50 transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
