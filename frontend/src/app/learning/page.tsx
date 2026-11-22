'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { progressApi, scenarioApi } from '@/lib/api';
import { ScenarioListItem, UserProgressStats, DifficultyLevel } from '@/types';
import VariableProximity from '@/components/VariableProximity';
import { IconBugType, IconHint } from '@/components/VortIcons';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ChevronRight,
  Bug,
  Lightbulb,
  TrendingUp,
  Play,
  RotateCcw,
  Code2,
  Zap,
  Settings,
  Search,
} from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';

// ── Constants ──────────────────────────────────────────────────────────────

const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  { label: string; color: string }
> = {
  beginner: {
    label: 'Beginner',
    color: 'bg-green-500/20 text-green-400 border-green-500/30',
  },
  intermediate: {
    label: 'Intermediate',
    color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  },
  advanced: {
    label: 'Advanced',
    color: 'bg-red-500/20 text-red-400 border-red-500/30',
  },
};

type FilterTab = DifficultyLevel | 'all';

// ── Page ──────────────────────────────────────────────────────────────────

export default function LearningPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  const [scenarios, setScenarios] = useState<ScenarioListItem[]>([]);
  const [progress, setProgress] = useState<UserProgressStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const subtitleRef = useRef<HTMLDivElement>(null);

  // Redirect unauthenticated visitors
  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  // Fetch scenarios + progress in parallel
  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([scenarioApi.list('learning'), progressApi.getMyStats()])
      .then(([scenRes, progRes]) => {
        setScenarios(scenRes.scenarios);
        setProgress(progRes);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  // ── Loading state ────────────────────────────────────────────────────────

  if (isLoading || loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <VortLoader size="lg" />
          <p className="text-beige-400 animate-pulse">Loading challenges...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) return null;

  // ── Derived data ─────────────────────────────────────────────────────────

  const solvedSet = new Set(progress?.scenarios_solved ?? []);
  const learnStats = progress?.mode_stats?.learning;
  const solvedCount = learnStats?.solved ?? 0;
  const totalCount = learnStats?.total ?? scenarios.length;
  const progressPct = totalCount ? Math.round((solvedCount / totalCount) * 100) : 0;

  const filterCounts: Record<FilterTab, number> = {
    all: scenarios.length,
    beginner: scenarios.filter((s) => s.difficulty === 'beginner').length,
    intermediate: scenarios.filter((s) => s.difficulty === 'intermediate').length,
    advanced: scenarios.filter((s) => s.difficulty === 'advanced').length,
  };

  const filtered =
    (filter === 'all' ? scenarios : scenarios.filter((s) => s.difficulty === filter))
      .filter((s) => !search || s.title.toLowerCase().includes(search.toLowerCase()) || s.description?.toLowerCase().includes(search.toLowerCase()))
      .filter((s) => typeFilter === 'all' || s.bug_type === typeFilter);

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-dark-950 bg-grid overflow-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-primary w-96 h-96 -top-48 -left-48 opacity-20 animate-pulse-glow" />
        <div className="orb-secondary w-80 h-80 bottom-0 right-1/4 opacity-20 animate-pulse-glow animation-delay-300" />
      </div>

      {/* ── Navigation ─────────────────────────────────────────────────── */}
      <nav className="glass border-b border-dark-700/30 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl" />
                <span className="text-xl font-bold gradient-text">VORTRIQ</span>
              </Link>
              <span className="text-dark-500 text-sm hidden sm:inline">
                / Learning Mode
              </span>
            </div>
            <Link
              href="/dashboard"
              className="nav-link flex items-center gap-1 text-sm"
            >
              Dashboard <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Main content ───────────────────────────────────────────────── */}
      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Page header */}
        <div className="mb-10 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-400/15 border border-primary-400/25 mb-4">
            <BookOpen size={13} className="text-primary-300" />
            <span className="text-xs font-medium text-primary-300">
              Learning Mode
            </span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold text-beige-100 mb-4">
            Debugging Challenges
          </h1>
          {/* VariableProximity subtitle — text weight morphs near cursor */}
          <div
            ref={subtitleRef}
            style={{ position: 'relative' }}
            className="cursor-default"
          >
            <VariableProximity
              label="Work through guided Python debugging exercises. Each challenge is based on real coding mistakes you'll encounter in production."
              className="text-lg text-beige-400 max-w-2xl leading-relaxed block"
              fromFontVariationSettings="'wght' 400, 'opsz' 9"
              toFontVariationSettings="'wght' 700, 'opsz' 40"
              containerRef={subtitleRef as React.RefObject<HTMLElement>}
              radius={200}
              falloff="ease"
            />
          </div>
        </div>

        {/* ── Progress summary card ───────────────────────────────────── */}
        <div className="card-glow mb-8 animate-fade-in animation-delay-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-primary-400" />
              <span className="text-beige-100 font-semibold">
                Your Learning Progress
              </span>
            </div>
            <span className="text-beige-400 text-sm font-mono">
              {solvedCount}/{totalCount} solved
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-2 bg-dark-800 rounded-full overflow-hidden mb-5">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Stat trio */}
          <div className="grid grid-cols-3 divide-x divide-dark-700/50 text-center">
            <div className="px-4">
              <p className="text-xl font-bold text-green-400">{solvedCount}</p>
              <p className="text-xs text-beige-500 mt-0.5">Solved</p>
            </div>
            <div className="px-4">
              <p className="text-xl font-bold text-primary-400">
                {progress?.accuracy_rate ?? 0}%
              </p>
              <p className="text-xs text-beige-500 mt-0.5">Accuracy</p>
            </div>
            <div className="px-4">
              <p className="text-xl font-bold text-secondary-400">
                {progress?.total_attempts ?? 0}
              </p>
              <p className="text-xs text-beige-500 mt-0.5">Attempts</p>
            </div>
          </div>
        </div>

        {/* ── Search + type filter ────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4 animate-fade-in animation-delay-100">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-beige-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scenarios..."
              className="input-field pl-9 py-2 text-sm w-full"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {(['all', 'debugging', 'optimization', 'bug_fix'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border capitalize ${
                  typeFilter === t
                    ? 'bg-primary-400/20 text-primary-300 border-primary-400/40'
                    : 'text-beige-400 border-dark-700 hover:border-dark-600 hover:text-beige-300'
                }`}
              >
                {t === 'all' ? 'All Types' : t === 'bug_fix' ? 'Bug Fix' : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* ── Difficulty filter tabs ──────────────────────────────────── */}
        <div className="flex flex-wrap gap-2 mb-6 animate-fade-in animation-delay-100">
          {(['all', 'beginner', 'intermediate', 'advanced'] as FilterTab[]).map(
            (d) => {
              const label =
                d === 'all' ? 'All' : DIFFICULTY_CONFIG[d as DifficultyLevel].label;
              const count = filterCounts[d];
              return (
                <button
                  key={d}
                  onClick={() => setFilter(d)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${
                    filter === d
                      ? 'bg-primary-400/20 text-primary-300 border-primary-400/40'
                      : 'text-beige-400 border-dark-700 hover:border-dark-600 hover:text-beige-300'
                  }`}
                >
                  {label}{' '}
                  <span className="opacity-50 text-xs">({count})</span>
                </button>
              );
            }
          )}
        </div>

        {/* ── Challenge grid ──────────────────────────────────────────── */}
        {filtered.length === 0 ? (
          <div className="card-glow text-center py-20">
            <Code2 className="mx-auto text-dark-600 mb-3" size={40} />
            <p className="text-beige-400">
              No challenges available for this difficulty yet.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-fade-in animation-delay-200">
            {filtered.map((scenario) => {
              const solved = solvedSet.has(scenario.id);
              const diff = DIFFICULTY_CONFIG[scenario.difficulty];

              return (
                <div
                  key={scenario.id}
                  className={`card-glow group flex flex-col gap-3 transition-all hover:border-primary-500/30 hover:-translate-y-0.5 ${
                    solved ? 'border-green-500/20' : ''
                  }`}
                >
                  {/* Top row: difficulty badge + order index + solved icon */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full border capitalize ${diff.color}`}
                      >
                        {diff.label}
                      </span>
                      <span className="text-xs font-mono text-dark-400 bg-dark-800/60 px-2 py-0.5 rounded-full border border-dark-700/40">
                        #{scenario.order_index}
                      </span>
                    </div>
                    {solved ? (
                      <CheckCircle2
                        size={18}
                        className="text-green-400 shrink-0 mt-0.5"
                        aria-label="Solved"
                      />
                    ) : (
                      <Circle
                        size={18}
                        className="text-dark-600 shrink-0 mt-0.5"
                        aria-label="Not yet solved"
                      />
                    )}
                  </div>

                  {/* Bug type label */}
                  <div className="flex items-center gap-1.5">
                    <IconBugType size={14} />
                    <span className="text-xs font-mono text-secondary-400">
                      {scenario.bug_type}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-beige-100 leading-snug group-hover:text-white transition-colors">
                    {scenario.title}
                  </h3>

                  {/* Description — clamps to 2 lines */}
                  <p className="text-sm text-beige-500 leading-relaxed flex-1 line-clamp-2">
                    {scenario.description}
                  </p>

                  {/* Hint availability indicator */}
                  {scenario.hint && (
                    <div className="flex items-center gap-1.5 text-xs text-yellow-400/60">
                      <IconHint size={13} />
                      <span>Hint available</span>
                    </div>
                  )}

                  {/* CTA */}
                  <button
                    onClick={() =>
                      router.push(
                        `/code-editor?mode=learning&scenario=${scenario.id}`
                      )
                    }
                    className={`mt-auto flex items-center justify-center gap-2 text-sm font-semibold py-2.5 px-4 rounded-xl transition-all ${
                      solved
                        ? 'bg-green-500/10 text-green-400 hover:bg-green-500/20 border border-green-500/20'
                        : 'btn-primary'
                    }`}
                  >
                    {solved ? (
                      <>
                        <RotateCcw size={14} /> Review Again
                      </>
                    ) : (
                      <>
                        <Play size={14} /> Start Challenge
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
