'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const QUOTES = [
  { text: 'Every bug you fix is a lesson learned.', author: 'Debugging wisdom' },
  { text: 'Code is like humour. When you have to explain it, it\'s bad.', author: 'Cory House' },
  { text: 'The best error message is the one that never shows up.', author: 'Thomas Fuchs' },
  { text: 'First, solve the problem. Then, write the code.', author: 'John Johnson' },
  { text: 'Programming isn\'t about what you know; it\'s about what you can figure out.', author: 'Chris Pine' },
  { text: 'Any fool can write code that a computer can understand. Good programmers write code that humans can understand.', author: 'Martin Fowler' },
  { text: 'It\'s not a bug — it\'s an undocumented feature.', author: 'Anonymous' },
  { text: 'Simplicity is the soul of efficiency.', author: 'Austin Freeman' },
  { text: 'Make it work, make it right, make it fast.', author: 'Kent Beck' },
  { text: 'Clean code always looks like it was written by someone who cares.', author: 'Robert C. Martin' },
  { text: 'Every great developer you know got there by solving problems they were unqualified to solve.', author: 'Patrick McKenzie' },
  { text: 'Don\'t watch the clock; do what it does. Keep going.', author: 'Sam Levenson' },
];

interface Props {
  intervalMs?: number;
  className?: string;
}

export default function MotivationalQuote({ intervalMs = 8000, className = '' }: Props) {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * QUOTES.length));

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % QUOTES.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  const quote = QUOTES[index];

  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <Sparkles size={14} className="text-accent-400 mt-0.5 flex-shrink-0" />
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.35 }}
        >
          <p className="text-beige-400 text-xs italic leading-relaxed">
            &ldquo;{quote.text}&rdquo;
          </p>
          <p className="text-beige-600 text-xs mt-0.5">— {quote.author}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
