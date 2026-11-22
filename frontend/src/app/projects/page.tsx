'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { projectsApi } from '@/lib/api';
import { ProjectChallengeListItem, DifficultyLevel } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { NavBar, VortLoader } from '@/components';

const DIFFICULTY_TABS: { label: string; value: string }[] = [
  { label: 'All', value: 'all' },
  { label: 'Beginner', value: 'beginner' },
  { label: 'Intermediate', value: 'intermediate' },
  { label: 'Advanced', value: 'advanced' },
];

const LANGUAGE_TABS: { label: string; value: string }[] = [
  { label: 'All Languages', value: 'all' },
  { label: 'Python', value: 'python' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'Java', value: 'java' },
  { label: 'C++', value: 'cpp' },
];

const DIFFICULTY_COLORS: Record<DifficultyLevel, string> = {
  beginner: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  intermediate: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  advanced: 'bg-red-500/20 text-red-400 border-red-500/30',
};

const LANGUAGE_ICONS: Record<string, string> = {
  python: '🐍',
  javascript: '⚡',
  java: '☕',
  cpp: '⚙️',
};

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 32, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring' as const, stiffness: 260, damping: 20 } },
};

export default function ProjectsPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuth();
  const [challenges, setChallenges] = useState<ProjectChallengeListItem[]>([]);
  const [filter, setFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    const diff = filter === 'all' ? undefined : filter;
    const lang = languageFilter === 'all' ? undefined : languageFilter;
    setLoading(true);
    projectsApi
      .list(diff, lang)
      .then(setChallenges)
      .catch(() => setError('Failed to load project challenges'))
      .finally(() => setLoading(false));
  }, [filter, languageFilter]);

  const parseSkillTags = (raw: string | null): string[] => {
    if (!raw) return [];
    try {
      return JSON.parse(raw) as string[];
    } catch {
      return [];
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <VortLoader size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white">
      <NavBar />
      {/* Header */}
      <div className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-gradient-to-r from-violet-600/10 via-fuchsia-600/10 to-indigo-600/10 pointer-events-none" />
        <div className="max-w-6xl mx-auto px-6 py-14">
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-violet-400 text-sm font-semibold tracking-widest uppercase mb-2">
              Mini IDE
            </p>
            <h1 className="text-4xl font-black tracking-tight mb-3">
              Project Challenges
            </h1>
            <p className="text-gray-400 max-w-xl text-base">
              Debug real multi-file projects. Fix bugs across interdependent files in a lightweight browser IDE with live execution.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Language filter tabs */}
        <motion.div
          className="flex gap-2 mb-6 flex-wrap"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <span className="text-sm font-semibold text-gray-400 self-center">Language:</span>
          {LANGUAGE_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setLanguageFilter(tab.value)}
              className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all duration-200
                ${languageFilter === tab.value
                  ? 'bg-violet-600 border-violet-500 text-white shadow-lg shadow-violet-600/25'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </motion.div>

        {/* Difficulty filter tabs */}
        <motion.div
          className="flex gap-2 mb-10 flex-wrap"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <span className="text-sm font-semibold text-gray-400 self-center">Difficulty:</span>
          {DIFFICULTY_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value)}
              className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all duration-200
                ${filter === tab.value
                  ? 'bg-violet-600 border-violet-500 text-white shadow-lg shadow-violet-600/25'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </motion.div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-white/5 border border-white/10 p-6 animate-pulse h-52" />
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="text-center text-red-400 py-20">{error}</div>
        )}

        {/* Empty state */}
        {!loading && !error && challenges.length === 0 && (
          <motion.div
            className="text-center py-24"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-5xl mb-4">🗂️</p>
            <p className="text-gray-400 text-lg">No project challenges found.</p>
          </motion.div>
        )}

        {/* Challenge grid */}
        {!loading && !error && challenges.length > 0 && (
          <AnimatePresence mode="wait">
            <motion.div
              key={filter}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              variants={containerVariants}
              initial="hidden"
              animate="show"
            >
              {challenges.map((challenge) => {
                const tags = parseSkillTags(challenge.skill_tags);
                return (
                  <motion.div
                    key={challenge.id}
                    variants={cardVariants}
                    whileHover={{ y: -4, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="group relative rounded-2xl bg-white/[0.04] border border-white/10
                      hover:border-violet-500/40 hover:bg-white/[0.07]
                      transition-colors duration-200 cursor-pointer overflow-hidden"
                    onClick={() => router.push(`/projects/${challenge.id}`)}
                  >
                    {/* Glow accent */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300
                      bg-gradient-to-br from-violet-600/5 to-fuchsia-600/5 pointer-events-none" />

                    <div className="p-6">
                      {/* Top: language icon + difficulty */}
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-2xl" title={challenge.language}>
                          {LANGUAGE_ICONS[challenge.language] ?? '💻'}
                        </span>
                        <span className={`text-xs font-bold border rounded-full px-3 py-1 ${DIFFICULTY_COLORS[challenge.difficulty as DifficultyLevel] ?? 'bg-gray-500/20 text-gray-400'}`}>
                          {challenge.difficulty.charAt(0).toUpperCase() + challenge.difficulty.slice(1)}
                        </span>
                      </div>

                      <h2 className="text-base font-bold text-white mb-2 line-clamp-2 group-hover:text-violet-300 transition-colors">
                        {challenge.title}
                      </h2>
                      <p className="text-gray-500 text-xs line-clamp-2 mb-4">
                        {challenge.description}
                      </p>

                      {/* File chips */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {challenge.file_names.slice(0, 4).map((fn) => (
                          <span key={fn} className="text-[10px] bg-gray-800 text-gray-400 rounded px-2 py-0.5 font-mono">
                            {fn}
                          </span>
                        ))}
                        {challenge.file_names.length > 4 && (
                          <span className="text-[10px] bg-gray-800 text-gray-500 rounded px-2 py-0.5">
                            +{challenge.file_names.length - 4} more
                          </span>
                        )}
                      </div>

                      {/* Bottom row */}
                      <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                        <div className="flex gap-1 flex-wrap">
                          {tags.slice(0, 2).map((t) => (
                            <span key={t} className="text-[10px] text-violet-400 bg-violet-500/10 border border-violet-500/20 rounded px-2 py-0.5">
                              {t}
                            </span>
                          ))}
                        </div>
                        {challenge.time_limit && (
                          <span className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded px-2 py-0.5 flex items-center gap-1">
                            ⏱ {challenge.time_limit}s
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
