import React, { useEffect, useRef, useState } from 'react';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  /** Scramble ticks before the reveal phase begins */
  scrambleTicks?: number;
  characters?: string;
  className?: string;
  parentClassName?: string;
  encryptedClassName?: string;
  animateOn?: 'hover' | 'view';
  /** Delay in ms before animation starts (useful for staggering multiple elements) */
  delay?: number;
}

const DEFAULT_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?ΑΒΓΔΩΨΞΦλπθσδ∑∏∂∇≠≈√∞';

const rnd = (chars: string) => chars[Math.floor(Math.random() * chars.length)];

const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  speed = 40,
  scrambleTicks = 10,
  characters = DEFAULT_CHARS,
  className = '',
  parentClassName = '',
  encryptedClassName = '',
  animateOn = 'hover',
  delay = 0,
}) => {
  const [display, setDisplay] = useState<string>('');
  const [phase, setPhase] = useState<'idle' | 'scramble' | 'reveal' | 'done'>('idle');
  const ref = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Start = blank → scramble random chars → sequential reveal
  const startAnimation = () => {
    if (phase !== 'idle') return;

    const trigger = () => {
      setPhase('scramble');
      let tick = 0;

      timerRef.current = setInterval(() => {
        tick++;

        if (tick <= scrambleTicks) {
          // Phase 1: full random scramble
          setDisplay(
            text
              .split('')
              .map((c) => (c === ' ' ? ' ' : rnd(characters)))
              .join('')
          );
        } else {
          // Phase 2: sequential left-to-right reveal
          const revealed = tick - scrambleTicks;
          if (revealed > text.length) {
            setDisplay(text);
            setPhase('done');
            clearInterval(timerRef.current!);
            return;
          }
          setDisplay(
            text
              .split('')
              .map((c, i) => {
                if (c === ' ') return ' ';
                if (i < revealed) return c;
                return rnd(characters);
              })
              .join('')
          );
        }
      }, speed);
    };

    if (delay > 0) {
      setTimeout(trigger, delay);
    } else {
      trigger();
    }
  };

  useEffect(() => {
    if (animateOn === 'view') {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            startAnimation();
            observer.disconnect();
          }
        },
        { threshold: 0.15 }
      );
      if (ref.current) observer.observe(ref.current);
      return () => observer.disconnect();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (animateOn === 'hover' && phase === 'idle') startAnimation();
  };

  const shownText = phase === 'idle' ? text : display;
  const isScrambling = phase === 'scramble';

  return (
    <span ref={ref} className={parentClassName} onMouseEnter={handleMouseEnter}>
      <span className={isScrambling ? (encryptedClassName || className) : className}>
        {shownText}
      </span>
    </span>
  );
};

export default DecryptedText;
