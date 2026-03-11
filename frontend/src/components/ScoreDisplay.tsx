'use client';

import { ScoreBreakdown } from '@/types';

interface ScoreDisplayProps {
  score: number | null | undefined;
  breakdown: ScoreBreakdown | null | undefined;
}

function ScoreRing({ score }: { score: number }) {
  const color =
    score >= 70 ? 'text-green-400' : score >= 40 ? 'text-yellow-400' : 'text-red-400';
  const ring =
    score >= 70 ? 'border-green-500/60' : score >= 40 ? 'border-yellow-500/60' : 'border-red-500/60';
  const label =
    score >= 70 ? 'Great work!' : score >= 40 ? 'Keep practising' : 'Needs improvement';

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`w-24 h-24 rounded-full border-4 ${ring} flex items-center justify-center bg-dark-900`}
      >
        <span className={`text-3xl font-bold ${color}`}>{Math.round(score)}</span>
      </div>
      <span className="text-xs text-gray-400">{label}</span>
    </div>
  );
}

function PenaltyPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`flex flex-col items-center px-3 py-1.5 rounded-lg ${color}`}>
      <span className="text-lg font-semibold">-{value}</span>
      <span className="text-xs opacity-75">{label}</span>
    </div>
  );
}

export default function ScoreDisplay({ score, breakdown }: ScoreDisplayProps) {
  if (score == null) return null;

  return (
    <div className="mt-4 p-5 rounded-xl bg-dark-800/60 border border-dark-700/50">
      <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">
        Challenge Score
      </h3>

      <div className="flex items-center gap-6 flex-wrap">
        <ScoreRing score={score} />

        {breakdown && (
          <div className="flex-1">
            <p className="text-xs text-gray-500 mb-2">Penalty breakdown</p>
            <div className="flex gap-2 flex-wrap">
              {breakdown.time_penalty != null && breakdown.time_penalty > 0 && (
                <PenaltyPill
                  label="Time"
                  value={Math.round(breakdown.time_penalty)}
                  color="bg-blue-500/20 text-blue-300"
                />
              )}
              {breakdown.hint_penalty > 0 && (
                <PenaltyPill
                  label="Hints"
                  value={Math.round(breakdown.hint_penalty)}
                  color="bg-orange-500/20 text-orange-300"
                />
              )}
              {breakdown.attempt_penalty > 0 && (
                <PenaltyPill
                  label="Retries"
                  value={Math.round(breakdown.attempt_penalty)}
                  color="bg-purple-500/20 text-purple-300"
                />
              )}
              {breakdown.time_penalty === 0 &&
                breakdown.hint_penalty === 0 &&
                breakdown.attempt_penalty === 0 && (
                  <span className="text-sm text-green-400">No penalties — perfect run!</span>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
