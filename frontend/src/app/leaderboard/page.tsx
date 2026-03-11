'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { progressApi } from '@/lib/api';
import { LeaderboardEntry } from '@/types';
import { Trophy, ChevronRight, BarChart2, Clock } from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';

const MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export default function LeaderboardPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    progressApi
      .getLeaderboard()
      .then((res) => setEntries(res.entries))
      .catch(() => setError('Failed to load leaderboard.'))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <VortLoader size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950 bg-grid overflow-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-accent w-96 h-96 -top-48 -right-48 opacity-10 animate-pulse-glow" />
        <div className="orb-primary w-64 h-64 bottom-0 left-1/4 opacity-10 animate-pulse-glow animation-delay-300" />
      </div>

      {/* Nav */}
      <nav className="glass border-b border-dark-700/30 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl" />
                <span className="text-xl font-bold gradient-text">VORTRIQ</span>
              </Link>
              <span className="text-dark-500 text-sm hidden sm:inline">/ Leaderboard</span>
            </div>
            <Link href="/dashboard" className="nav-link flex items-center gap-1 text-sm">
              Dashboard <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      </nav>

      <main className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="mb-10 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent-400/15 border border-accent-400/25 mb-4">
            <Trophy size={13} className="text-accent-300" />
            <span className="text-xs font-medium text-accent-300">Global Rankings</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold text-beige-100 mb-2">Leaderboard</h1>
          <p className="text-beige-400 text-lg">Top performers ranked by total challenge score</p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-20">
            <VortLoader size="md" />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="card-glow border-red-500/30 bg-red-500/5 text-red-300 px-5 py-4">
            {error}
          </div>
        )}

        {/* Empty */}
        {!loading && !error && entries.length === 0 && (
          <div className="text-center py-20 text-beige-500">
            No scores yet — be the first to complete a challenge!
          </div>
        )}

        {/* Entries */}
        {!loading && !error && entries.length > 0 && (
          <div className="space-y-3">
            {entries.map((entry) => {
              const medal = MEDAL[entry.rank];
              const isTop3 = entry.rank <= 3;

              return (
                <div
                  key={entry.user_id}
                  className={`flex items-center gap-4 px-5 py-4 rounded-xl border transition-all ${
                    isTop3
                      ? 'bg-dark-900/80 border-accent-500/30 shadow-lg'
                      : 'bg-dark-900/40 border-dark-700/40 hover:border-dark-600/60'
                  }`}
                >
                  {/* Rank */}
                  <div className="w-10 text-center shrink-0">
                    {medal ? (
                      <span className="text-2xl">{medal}</span>
                    ) : (
                      <span className="text-sm font-bold text-beige-500 font-mono">#{entry.rank}</span>
                    )}
                  </div>

                  {/* Username */}
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold truncate ${isTop3 ? 'text-beige-100' : 'text-beige-300'}`}>
                      {entry.username}
                    </p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-beige-500">
                        {entry.simulations_completed} challenge{entry.simulations_completed !== 1 ? 's' : ''} solved
                      </span>
                      {entry.average_time != null && (
                        <span className="flex items-center gap-1 text-xs text-beige-500">
                          <Clock size={10} />
                          avg {entry.average_time}s
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Score */}
                  <div className="text-right shrink-0">
                    <span className={`text-xl font-bold font-mono ${
                      isTop3 ? 'text-accent-400' : 'text-beige-300'
                    }`}>
                      {entry.total_score.toLocaleString()}
                    </span>
                    <p className="text-xs text-beige-500">pts</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
