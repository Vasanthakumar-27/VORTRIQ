import React, { useRef, useEffect, useState } from 'react';

interface VariableProximityProps {
  label: string;
  className?: string;
  fromFontVariationSettings?: string;
  toFontVariationSettings?: string;
  containerRef: React.RefObject<HTMLElement>;
  radius?: number;
  falloff?: 'linear' | 'ease';
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const parseFontSettings = (settings: string) => {
  const regex = /'([\w]+)'\s+([\d.]+)/g;
  let match;
  const result: Record<string, number> = {};
  while ((match = regex.exec(settings))) {
    result[match[1]] = parseFloat(match[2]);
  }
  return result;
};

const interpolateSettings = (from: Record<string, number>, to: Record<string, number>, t: number) => {
  const keys = Object.keys(from);
  return keys.map(key => `"${key}" ${lerp(from[key], to[key], t)}`).join(', ');
};

const VariableProximity: React.FC<VariableProximityProps> = ({
  label,
  className = '',
  fromFontVariationSettings = "'wght' 400, 'opsz' 9",
  toFontVariationSettings = "'wght' 1000, 'opsz' 40",
  containerRef,
  radius = 100,
  falloff = 'linear',
}) => {
  const spanRef = useRef<HTMLSpanElement>(null);
  const [variation, setVariation] = useState(fromFontVariationSettings);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!containerRef.current || !spanRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      let t = Math.max(0, 1 - dist / radius);
      if (falloff === 'ease') t = t * t * (3 - 2 * t);
      const from = parseFontSettings(fromFontVariationSettings);
      const to = parseFontSettings(toFontVariationSettings);
      setVariation(interpolateSettings(from, to, t));
    };
    const node = containerRef.current;
    if (node) node.addEventListener('mousemove', handleMove);
    if (node) node.addEventListener('mouseleave', () => setVariation(fromFontVariationSettings));
    return () => {
      if (node) node.removeEventListener('mousemove', handleMove);
      if (node) node.removeEventListener('mouseleave', () => setVariation(fromFontVariationSettings));
    };
    // eslint-disable-next-line
  }, [containerRef, fromFontVariationSettings, toFontVariationSettings, radius, falloff]);

  return (
    <span
      ref={spanRef}
      className={className}
      style={{ fontVariationSettings: variation, transition: 'font-variation-settings 0.2s' }}
    >
      {label}
    </span>
  );
};

export default VariableProximity;
