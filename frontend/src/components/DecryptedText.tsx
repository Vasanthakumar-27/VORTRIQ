import React, { useEffect, useRef, useState } from 'react';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  maxIterations?: number;
  characters?: string;
  className?: string;
  parentClassName?: string;
  encryptedClassName?: string;
  animateOn?: 'hover' | 'view';
  revealDirection?: 'start' | 'end';
  sequential?: boolean;
  useOriginalCharsOnly?: boolean;
}

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';

const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  speed = 40,
  maxIterations = 8,
  characters = DEFAULT_CHARS,
  className = '',
  parentClassName = '',
  encryptedClassName = '',
  animateOn = 'hover',
  revealDirection = 'start',
  sequential = false,
  useOriginalCharsOnly = true,
}) => {
  const [display, setDisplay] = useState(text);
  const [revealed, setRevealed] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (animateOn === 'view') {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            reveal();
            observer.disconnect();
          }
        },
        { threshold: 0.2 }
      );
      if (ref.current) observer.observe(ref.current);
      return () => observer.disconnect();
    }
    // eslint-disable-next-line
  }, []);

  const randomChar = (i: number) => {
    if (useOriginalCharsOnly && text[i] && text[i] !== ' ') return text[i];
    return characters[Math.floor(Math.random() * characters.length)];
  };

  const reveal = () => {
    setRevealed(true);
    let iterations = 0;
    let revealedText = text.split('');
    let interval = setInterval(() => {
      let newText = revealedText.map((char, i) => {
        if (char === ' ' || (sequential && i > iterations)) return char;
        if (iterations >= maxIterations) return char;
        return randomChar(i);
      });
      setDisplay(newText.join(''));
      iterations++;
      if (iterations > maxIterations) {
        setDisplay(text);
        clearInterval(interval);
      }
    }, speed);
  };

  const handleMouseEnter = () => {
    if (animateOn === 'hover' && !revealed) reveal();
  };

  return (
    <span
      ref={ref}
      className={`${parentClassName}`}
      onMouseEnter={handleMouseEnter}
    >
      <span className={revealed ? className : encryptedClassName}>{display}</span>
    </span>
  );
};

export default DecryptedText;
