'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { progressApi, scenarioApi } from '@/lib/api';
import { ScenarioListItem, UserProgressStats, DifficultyLevel, CapabilityReport, ScenarioMode } from '@/types';
import VariableProximity from '@/components/VariableProximity';
import { IconBugType } from '@/components/VortIcons';
import {
  Trophy,
  CheckCircle2,
  Circle,
  ChevronRight,
  Bug,
  TrendingUp,
  Play,
  RotateCcw,
  Code2,
  Zap,
  Search,
  Siren,
  Wrench,
  FlaskConical,
  BookOpen,
  Dumbbell,
  Target,
} from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';

// ── Constants ──────────────────────────────────────────────────────────────

const DIFFICULTY_CONFIG: Record<DifficultyLevel, { label: string; color: string }> = {
  beginner: {
    label: 'Beginner',
    color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  },
  intermediate: {
    label: 'Intermediate',
    color: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  },
  advanced: {
    label: 'Advanced',
    color: 'bg-red-500/20 text-red-400 border-red-500/30',
  },
};

/** Map scenario_type → mission label + icon + color */
const MISSION_TYPE: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  debugging: {
    label: 'Incident',
    icon: <Siren size={11} />,
    color: 'text-red-400 bg-red-500/10 border-red-500/25',
  },
  bug_fix: {
    label: 'Repair',
    icon: <Wrench size={11} />,
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
  },
  optimization: {
    label: 'Mission',
    icon: <Zap size={11} />,
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
  },
};
const MISSION_FALLBACK = {
  label: 'Investigation',
  icon: <FlaskConical size={11} />,
  color: 'text-violet-400 bg-violet-500/10 border-violet-500/25',
};

const LANG_CHIPS = [
  { id: 'all',        label: 'All Languages' },
  { id: 'python',     label: 'Python' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'java',       label: 'Java' },
  { id: 'cpp',        label: 'C++' },
] as const;
type LangFilter = typeof LANG_CHIPS[number]['id'];

const MODE_TABS: { id: ScenarioMode; label: string; icon: React.ReactNode }[] = [
  { id: 'learning',  label: 'Learn',     icon: <BookOpen size={14} /> },
  { id: 'practice',  label: 'Practice',  icon: <Dumbbell size={14} /> },
  { id: 'challenge', label: 'Challenge', icon: <Target size={14} /> },
];

type DiffFilter = DifficultyLevel | 'all';

// ── Page ──────────────────────────────────────────────────────────────────

export default function ChallengePage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  const [scenarios, setScenarios]         = useState<ScenarioListItem[]>([]);
  const [progress, setProgress]           = useState<UserProgressStats | null>(null);
  const [capabilityReport, setCapability] = useState<CapabilityReport | null>(null);
  const [loading, setLoading]             = useState(true);
  const [activeMode, setActiveMode]       = useState<ScenarioMode>('challenge');
  const [modeTransition, setModeTransition] = useState(false);
  const [diffFilter, setDiffFilter]       = useState<DiffFilter>('all');
  const [langFilter, setLangFilter]       = useState<LangFilter>('all');
  const [typeFilter, setTypeFilter]       = useState<string>('all');
  const [search, setSearch]               = useState('');

  const subtitleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  // Fetch scenarios whenever mode changes
  useEffect(() => {
    if (!isAuthenticated) return;
    setModeTransition(true);
    setLoading(true);
    Promise.all([
      scenarioApi.list(activeMode),
      progressApi.getMyStats(),
      progressApi.getCapabilityReport(),
    ])
      .then(([scenRes, progRes, capRes]) => {
        setScenarios(scenRes.scenarios);
        setProgress(progRes);
        setCapability(capRes);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setTimeout(() => setModeTransition(false), 50);
      });
  }, [isAuthenticated, activeMode]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0A0F1C' }}>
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
  const modeStats  = progress?.mode_stats?.[activeMode];
  const solvedCount = modeStats?.solved ?? 0;
  const totalCount  = modeStats?.total  ?? scenarios.length;
  const progressPct = totalCount ? Math.round((solvedCount / totalCount) * 100) : 0;

  const scoreByTitle = new Map<string, number>();
  capabilityReport?.trend?.forEach((item) => {
    if (item.score != null) scoreByTitle.set(item.scenario_title, item.score);
  });

  // Client-side language filter: check languages_enabled JSON field
  function matchesLang(s: ScenarioListItem): boolean {
    if (langFilter === 'all') return true;
    try {
      const langs: string[] = typeof s.languages_enabled === 'string'
        ? JSON.parse(s.languages_enabled)
        : (s.languages_enabled ?? []);
      return langs.map((l: string) => l.toLowerCase()).includes(langFilter);
    } catch {
      return s.language?.toLowerCase() === langFilter;
    }
  }

  const diffCounts: Record<DiffFilter, number> = {
    all:          scenarios.length,
    beginner:     scenarios.filter((s) => s.difficulty === 'beginner').length,
    intermediate: scenarios.filter((s) => s.difficulty === 'intermediate').length,
    advanced:     scenarios.filter((s) => s.difficulty === 'advanced').length,
  };

  const filtered = scenarios
    .filter((s) => diffFilter === 'all' || s.difficulty === diffFilter)
    .filter((s) => typeFilter === 'all' || (s.scenario_type ?? '') === typeFilter)
    .filter(matchesLang)
    .filter((s) =>
      !search ||
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.description?.toLowerCase().includes(search.toLowerCase())
    );

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen overflow-hidden" style={{ background: '#0A0F1C' }}>
      {/* Ambient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div
          className="absolute w-[32rem] h-[32rem] -top-48 -right-48 rounded-full blur-3xl opacity-10 animate-pulse-glow"
          style={{ background: 'radial-gradient(circle, #0D4475 0%, transparent 70%)' }}
        />
        <div
          className="absolute w-96 h-96 bottom-0 left-1/4 rounded-full blur-3xl opacity-10 animate-pulse-glow animation-delay-300"
          style={{ background: 'radial-gradient(circle, #81440F 0%, transparent 70%)' }}
        />
        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(#E5E7EB 1px, transparent 1px), linear-gradient(90deg, #E5E7EB 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* ── Navigation ─────────────────────────────────────────────────── */}
      <nav
        className="sticky top-0 z-50 border-b"
        style={{
          background: 'rgba(10,15,28,0.85)',
          backdropFilter: 'blur(16px)',
          borderColor: 'rgba(13,68,117,0.3)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 rounded-xl" style={{ background: 'linear-gradient(135deg, #0D4475, #81440F)' }} />
                <span className="text-xl font-bold" style={{ background: 'linear-gradient(135deg, #60a5fa, #fb923c)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  VORTRIQ
                </span>
              </Link>
              <span className="text-sm hidden sm:inline" style={{ color: 'rgba(229,231,235,0.3)' }}>/</span>
              <span className="text-sm font-medium hidden sm:inline" style={{ color: 'rgba(229,231,235,0.6)' }}>Challenge Hub</span>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/dashboard" className="flex items-center gap-1 text-sm transition-colors hover:text-white" style={{ color: 'rgba(229,231,235,0.6)' }}>
                Dashboard <ChevronRight size={14} />
              </Link>
              <Link href="/leaderboard" className="flex items-center gap-1.5 text-sm font-medium transition-colors" style={{ color: '#fb923c' }}>
                <Trophy size={14} />
                Leaderboard
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Main content ───────────────────────────────────────────────── */}
      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* ── Page header ─────────────────────────────────────────────── */}
        <div className="mb-10 animate-fade-in">
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border mb-4"
            style={{ background: 'rgba(129,68,15,0.15)', borderColor: 'rgba(129,68,15,0.35)' }}
          >
            <Target size={13} style={{ color: '#fb923c' }} />
            <span className="text-xs font-medium" style={{ color: '#fb923c' }}>Challenge Hub</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold mb-4" style={{ color: '#E5E7EB' }}>
            Mission Control
          </h1>
          <div ref={subtitleRef} style={{ position: 'relative' }} className="cursor-default">
            <VariableProximity
              label="Real-world engineering challenges. Missions, Incidents, Repairs, Investigations — all in one place."
              className="text-lg max-w-2xl leading-relaxed block text-gray-400"
              fromFontVariationSettings="'wght' 400, 'opsz' 9"
              toFontVariationSettings="'wght' 700, 'opsz' 40"
              containerRef={subtitleRef as React.RefObject<HTMLElement>}
              radius={200}
              falloff="ease"
            />
          </div>
        </div>

        {/* ── Mode toggle ─────────────────────────────────────────────── */}
        <div className="mb-8 animate-fade-in">
          <div
            className="inline-flex rounded-2xl p-1 gap-1"
            style={{ background: 'rgba(13,68,117,0.15)', border: '1px solid rgba(13,68,117,0.3)' }}
          >
            {MODE_TABS.map((tab) => {
              const active = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => { setActiveMode(tab.id); setDiffFilter('all'); setTypeFilter('all'); setSearch(''); }}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
                  style={
                    active
                      ? { background: tab.id === 'challenge' ? '#81440F' : '#0D4475', color: '#E5E7EB', boxShadow: '0 2px 12px rgba(0,0,0,0.4)' }
                      : { color: 'rgba(229,231,235,0.5)', background: 'transparent' }
                  }
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Progress card ───────────────────────────────────────────── */}
        <div
          className="rounded-2xl p-5 mb-8 animate-fade-in animation-delay-100 border"
          style={{ background: 'rgba(13,68,117,0.1)', borderColor: 'rgba(13,68,117,0.25)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} style={{ color: '#60a5fa' }} />
              <span className="font-semibold" style={{ color: '#E5E7EB' }}>
                {MODE_TABS.find((t) => t.id === activeMode)?.label} Progress
              </span>
            </div>
            <span className="text-sm font-mono" style={{ color: 'rgba(229,231,235,0.5)' }}>{solvedCount}/{totalCount} solved</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden mb-5" style={{ background: 'rgba(229,231,235,0.08)' }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #0D4475, #81440F)' }}
            />
          </div>
          <div className="grid grid-cols-3 divide-x text-center" style={{ borderColor: 'rgba(229,231,235,0.08)' }}>
            <div className="px-4">
              <p className="text-xl font-bold" style={{ color: '#4ade80' }}>{solvedCount}</p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(229,231,235,0.4)' }}>Solved</p>
            </div>
            <div className="px-4">
              <p className="text-xl font-bold" style={{ color: '#fb923c' }}>{progress?.accuracy_rate ?? 0}%</p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(229,231,235,0.4)' }}>Accuracy</p>
            </div>
            <div className="px-4">
              <p className="text-xl font-bold" style={{ color: '#60a5fa' }}>{progress?.total_attempts ?? 0}</p>
              <p className="text-xs mt-0.5" style={{ color: 'rgba(229,231,235,0.4)' }}>Attempts</p>
            </div>
          </div>
        </div>

        {/* ── Language chip selector ──────────────────────────────────── */}
        <div className="mb-4 animate-fade-in animation-delay-100">
          <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'rgba(229,231,235,0.35)' }}>Language</p>
          <div className="flex flex-wrap gap-2">
            {LANG_CHIPS.map((chip) => {
              const active = langFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setLangFilter(chip.id)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border"
                  style={
                    active
                      ? { background: 'rgba(129,68,15,0.25)', borderColor: '#81440F', color: '#fb923c' }
                      : { background: 'transparent', borderColor: 'rgba(229,231,235,0.12)', color: 'rgba(229,231,235,0.5)' }
                  }
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Mission type chips ──────────────────────────────────────── */}
        <div className="mb-4 animate-fade-in animation-delay-100">
          <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: 'rgba(229,231,235,0.35)' }}>Mission Type</p>
          <div className="flex flex-wrap gap-2">
            {(['all', 'debugging', 'bug_fix', 'optimization'] as const).map((t) => {
              const active = typeFilter === t;
              const mt = t === 'all' ? null : MISSION_TYPE[t];
              const label = t === 'all' ? 'All Types' : mt?.label ?? t;
              return (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border"
                  style={
                    active
                      ? { background: 'rgba(13,68,117,0.35)', borderColor: '#0D4475', color: '#93c5fd' }
                      : { background: 'transparent', borderColor: 'rgba(229,231,235,0.12)', color: 'rgba(229,231,235,0.5)' }
                  }
                >
                  {mt?.icon}
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Difficulty tabs + search ────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8 animate-fade-in animation-delay-100">
          <div className="flex flex-wrap gap-2 flex-1">
            {(['all', 'beginner', 'intermediate', 'advanced'] as DiffFilter[]).map((d) => {
              const active = diffFilter === d;
              const label = d === 'all' ? 'All' : DIFFICULTY_CONFIG[d as DifficultyLevel].label;
              return (
                <button
                  key={d}
                  onClick={() => setDiffFilter(d)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border"
                  style={
                    active
                      ? { background: 'rgba(229,231,235,0.1)', borderColor: 'rgba(229,231,235,0.3)', color: '#E5E7EB' }
                      : { background: 'transparent', borderColor: 'rgba(229,231,235,0.1)', color: 'rgba(229,231,235,0.4)' }
                  }
                >
                  {label}
                  <span className="ml-1 opacity-40 font-normal">({diffCounts[d]})</span>
                </button>
              );
            })}
          </div>
          <div className="relative sm:w-64">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'rgba(229,231,235,0.3)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search missions..."
              className="w-full rounded-xl pl-8 pr-3 py-2 text-sm outline-none transition-all"
              style={{
                background: 'rgba(229,231,235,0.05)',
                border: '1px solid rgba(229,231,235,0.1)',
                color: '#E5E7EB',
              }}
            />
          </div>
        </div>

        {/* ── Challenge grid ──────────────────────────────────────────── */}
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <VortLoader size="md" />
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="rounded-2xl border text-center py-20 animate-fade-in"
            style={{ background: 'rgba(13,68,117,0.08)', borderColor: 'rgba(13,68,117,0.2)' }}
          >
            <Code2 className="mx-auto mb-3 opacity-20" size={40} style={{ color: '#E5E7EB' }} />
            <p style={{ color: 'rgba(229,231,235,0.4)' }}>No missions match your filters.</p>
          </div>
        ) : (
          <div
            className={`grid sm:grid-cols-2 lg:grid-cols-3 gap-5 transition-opacity duration-200 ${modeTransition ? 'opacity-0' : 'opacity-100 animate-fade-in animation-delay-200'}`}
          >
            {filtered.map((scenario) => {
              const solved     = solvedSet.has(scenario.id);
              const diff       = DIFFICULTY_CONFIG[scenario.difficulty];
              const score      = scoreByTitle.get(scenario.title);
              const missionCfg = MISSION_TYPE[scenario.scenario_type ?? ''] ?? MISSION_FALLBACK;
              const scoreColor =
                score == null        ? ''
                : score >= 70        ? '#4ade80'
                : score >= 40        ? '#fbbf24'
                : '#f87171';

              return (
                <div
                  key={scenario.id}
                  className="group flex flex-col gap-3 rounded-2xl p-5 border transition-all duration-200 hover:-translate-y-1 cursor-pointer"
                  style={{
                    background: solved
                      ? 'rgba(74,222,128,0.04)'
                      : 'rgba(13,68,117,0.08)',
                    borderColor: solved
                      ? 'rgba(74,222,128,0.2)'
                      : 'rgba(13,68,117,0.25)',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = solved ? 'rgba(74,222,128,0.4)' : '#0D4475';
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 30px rgba(13,68,117,0.2)`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = solved ? 'rgba(74,222,128,0.2)' : 'rgba(13,68,117,0.25)';
                    (e.currentTarget as HTMLElement).style.boxShadow = 'none';
                  }}
                >
                  {/* Top row: mission type + solved indicator */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border ${missionCfg.color}`}
                    >
                      {missionCfg.icon}
                      {missionCfg.label}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {solved && score != null && (
                        <span className="text-sm font-bold" style={{ color: scoreColor }}>
                          {Math.round(score)}pt
                        </span>
                      )}
                      {solved ? (
                        <CheckCircle2 size={17} style={{ color: '#4ade80' }} />
                      ) : (
                        <Circle size={17} style={{ color: 'rgba(229,231,235,0.15)' }} />
                      )}
                    </div>
                  </div>

                  {/* Difficulty + order */}
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${diff.color}`}>
                      {diff.label}
                    </span>
                    <span
                      className="text-xs font-mono px-2 py-0.5 rounded-full border"
                      style={{ color: 'rgba(229,231,235,0.3)', borderColor: 'rgba(229,231,235,0.08)', background: 'rgba(229,231,235,0.04)' }}
                    >
                      #{scenario.order_index}
                    </span>
                  </div>

                  {/* Bug type */}
                  <div className="flex items-center gap-1.5">
                    <IconBugType size={14} />
                    <span className="text-xs font-mono truncate" style={{ color: '#fb923c' }}>{scenario.bug_type}</span>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold leading-snug transition-colors" style={{ color: '#E5E7EB' }}>
                    {scenario.title}
                  </h3>

                  {/* Description */}
                  <p className="text-sm leading-relaxed flex-1 line-clamp-3" style={{ color: 'rgba(229,231,235,0.45)' }}>
                    {scenario.description}
                  </p>

                  {/* CTA */}
                  <button
                    onClick={() => router.push(`/code-editor?mode=${activeMode}&scenario=${scenario.id}`)}
                    className="mt-auto flex items-center justify-center gap-2 text-sm font-semibold py-2.5 px-4 rounded-xl transition-all"
                    style={
                      solved
                        ? { background: 'rgba(74,222,128,0.08)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)' }
                        : { background: 'linear-gradient(135deg, #0D4475, #81440F)', color: '#E5E7EB', border: '1px solid transparent' }
                    }
                    onMouseEnter={(e) => {
                      if (!solved) (e.currentTarget as HTMLElement).style.opacity = '0.85';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.opacity = '1';
                    }}
                  >
                    {solved ? (
                      <><RotateCcw size={14} /> Review Again</>
                    ) : (
                      <><Play size={14} /> {missionCfg.label === 'Mission' ? 'Start Mission' : missionCfg.label === 'Incident' ? 'Respond' : missionCfg.label === 'Repair' ? 'Start Repair' : 'Investigate'}</>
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
