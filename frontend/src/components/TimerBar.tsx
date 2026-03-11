'use client';

import { useEffect, useState, useRef } from 'react';
import { Clock } from 'lucide-react';

interface TimerBarProps {
  /** Total seconds for the countdown. */
  seconds: number;
  /** Whether the timer is running. Set to false to pause/stop. */
  active: boolean;
  /** Called when the countdown reaches 0. */
  onExpire: () => void;
  className?: string;
}

export default function TimerBar({ seconds, active, onExpire, className = '' }: TimerBarProps) {
  const [remaining, setRemaining] = useState(seconds);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  // Reset when a new scenario (different time limit) is loaded
  useEffect(() => {
    setRemaining(seconds);
  }, [seconds]);

  useEffect(() => {
    if (!active) return;
    if (remaining <= 0) {
      onExpireRef.current();
      return;
    }
    const id = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(id);
          onExpireRef.current();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [active, seconds]); // re-mount when active toggles or scenario changes

  const pct = seconds > 0 ? Math.max(0, (remaining / seconds) * 100) : 0;
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

  const barColor =
    pct > 50 ? 'bg-green-500' : pct > 25 ? 'bg-yellow-500' : 'bg-red-500';
  const textColor =
    pct > 50 ? 'text-green-400' : pct > 25 ? 'text-yellow-400' : 'text-red-400';
  const urgentPulse = pct <= 25 ? 'animate-pulse' : '';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Clock size={14} className={`${textColor} shrink-0 ${urgentPulse}`} />
      <div className="flex-1 h-1.5 bg-dark-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-1000`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-xs font-mono font-semibold ${textColor} ${urgentPulse} min-w-[38px] text-right`}>
        {timeStr}
      </span>
    </div>
  );
}
