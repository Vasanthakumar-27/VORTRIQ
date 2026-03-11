'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { achievementsApi } from '@/lib/api';
import { Achievement } from '@/types';
import { Award, ChevronRight, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import { VortLoader } from '@/components/VortLoader';

const CATEGORY_LABELS: Record<string, string> = {
  milestone: '🎯 Milestones',
  streak: '🔥 Streaks',
  skill: '⚡ Skills',
  special: '✨ Special',
};

export default function AchievementsPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    achievementsApi.getMyAchievements()
      .then((res) => setAchievements(res.achievements))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (isLoading || loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <VortLoader size="lg" />
          <p className="text-beige-400 animate-pulse">Loading achievements...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) return null;

  const earned = achievements.filter((a) => a.earned_at);
  const total = achievements.length;

  // Group by category
  const byCategory: Record<string, Achievement[]> = {};
  for (const a of achievements) {
    const cat = a.category ?? 'special';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(a);
  }

  return (
    <div className="min-h-screen bg-dark-950 bg-grid overflow-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-primary w-96 h-96 -top-48 -left-48 opacity-20 animate-pulse-glow" />
        <div className="orb-secondary w-80 h-80 bottom-0 right-1/4 opacity-20 animate-pulse-glow animation-delay-300" />
      </div>

      <nav className="glass border-b border-dark-700/30 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl" />
                <span className="text-xl font-bold gradient-text">VORTRIQ</span>
              </Link>
              <span className="text-dark-500 text-sm hidden sm:inline">/ Achievements</span>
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
            <Award size={13} className="text-accent-300" />
            <span className="text-xs font-medium text-accent-300">Achievement Board</span>
          </div>
          <h1 className="text-4xl font-extrabold text-beige-100 mb-2">Your Achievements</h1>
          <p className="text-beige-400">
            {earned.length} / {total} earned &mdash; keep solving to unlock more!
          </p>
        </div>

        {/* Progress bar */}
        <div className="card-glow mb-8 animate-fade-in animation-delay-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-beige-200 font-semibold">Overall progress</span>
            <span className="text-accent-400 font-bold font-mono">{earned.length}/{total}</span>
          </div>
          <div className="h-3 bg-dark-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-accent-400 to-accent-300 rounded-full transition-all duration-700"
              style={{ width: total ? `${(earned.length / total) * 100}%` : '0%' }}
            />
          </div>
        </div>

        {/* Achievement categories */}
        {Object.entries(byCategory).map(([cat, items]) => (
          <div key={cat} className="mb-8 animate-fade-in animation-delay-200">
            <h2 className="text-lg font-bold text-beige-200 mb-4">
              {CATEGORY_LABELS[cat] ?? cat}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((a) => {
                const isEarned = !!a.earned_at;
                return (
                  <motion.div
                    key={a.key}
                    whileHover={{ scale: 1.02 }}
                    className={`rounded-2xl border p-5 transition-all ${
                      isEarned
                        ? 'bg-dark-800/60 border-accent-400/30 shadow-lg shadow-accent-400/5'
                        : 'bg-dark-900/40 border-dark-700/40 opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`text-3xl w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        isEarned ? 'bg-accent-400/15' : 'bg-dark-800/60 grayscale'
                      }`}>
                        {isEarned ? a.icon : <Lock size={20} className="text-dark-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold text-sm ${isEarned ? 'text-beige-100' : 'text-dark-400'}`}>
                          {a.name}
                        </p>
                        <p className={`text-xs mt-0.5 leading-relaxed ${isEarned ? 'text-beige-400' : 'text-dark-600'}`}>
                          {a.description}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className={`text-xs font-semibold ${isEarned ? 'text-accent-400' : 'text-dark-500'}`}>
                            +{a.xp_reward} XP
                          </span>
                          {isEarned && a.earned_at && (
                            <span className="text-xs text-dark-500">
                              · {new Date(a.earned_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ))}

        {achievements.length === 0 && (
          <div className="card-glow text-center py-20">
            <Award className="mx-auto text-dark-600 mb-3" size={40} />
            <p className="text-beige-400">No achievements found. Start solving to earn your first badge!</p>
          </div>
        )}
      </main>
    </div>
  );
}
