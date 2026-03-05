'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { ProfileDropdown, ChangePasswordModal, UploadDetailsModal } from '@/components';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Code2,
  Bug,
  Timer,
  TrendingUp,
  LogOut,
  User,
  Zap,
  Target,
  Award,
  ChevronRight,
  Loader2,
  Play,
  BookOpen,
  Trophy,
  Flame,
  Clock,
  Sparkles,
} from 'lucide-react';
import { progressApi, scenarioApi } from '@/lib/api';
import { UserProgressStats, ScenarioListItem } from '@/types';
import VariableProximity from '@/components/VariableProximity';

export default function DashboardPage() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [uploadDetailsOpen, setUploadDetailsOpen] = useState(false);
  const [stats, setStats] = useState<UserProgressStats | null>(null);
  const [firstScenarios, setFirstScenarios] = useState<Record<string, number | null>>({
    learning: null,
    practice: null,
    challenge: null,
  });
  const welcomeProximityRef = useRef<HTMLDivElement>(null);
  const modeProximityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    progressApi.getMyStats().then(setStats).catch(() => {});
    (['learning', 'practice', 'challenge'] as const).forEach((mode) => {
      scenarioApi.list(mode).then((res) => {
        const first = res.scenarios[0]?.id ?? null;
        setFirstScenarios((prev) => ({ ...prev, [mode]: first }));
      }).catch(() => {});
    });
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  const handleStartMode = (mode: string) => {
    const key = mode.toLowerCase() as 'learning' | 'practice' | 'challenge';
    const firstId = firstScenarios[key];
    toast.success(`Starting ${mode} mode...`);
    if (firstId) {
      router.push(`/code-editor?mode=${key}&scenario=${firstId}`);
    } else {
      router.push('/code-editor');
    }
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'practice': {
        const firstId = firstScenarios['practice'];
        toast.success('Loading random challenge...');
        router.push(firstId ? `/code-editor?mode=practice&scenario=${firstId}` : '/code-editor');
        break;
      }
      case 'progress':
        toast('Progress tracking coming soon!', { icon: '📊' });
        break;
      case 'achievements':
        toast('Achievements coming soon!', { icon: '🏆' });
        break;
      default:
        break;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-primary-500 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin text-primary-500" size={48} />
          <p className="text-beige-400 animate-pulse">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-primary-500 bg-grid">
      {/* Modals */}
      <ChangePasswordModal 
        open={changePasswordOpen} 
        onOpenChange={setChangePasswordOpen} 
      />
      <UploadDetailsModal 
        open={uploadDetailsOpen} 
        onOpenChange={setUploadDetailsOpen} 
      />

      {/* Ambient Background intentionally left blank for clean look */}

      {/* Navigation */}
      <nav className="glass border-b border-dark-700/30 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl" />
              </div>
              <span className="text-xl font-bold gradient-text">VORTRIQ</span>
            </div>
            <div className="flex items-center gap-4">
              <ProfileDropdown 
                onChangePassword={() => setChangePasswordOpen(true)}
                onUploadDetails={() => setUploadDetailsOpen(true)}
              />
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-10 animate-fade-in">
          <div className="flex items-center gap-3 mb-2">
            <Sparkles className="text-accent-400" size={24} />
            <span className="text-beige-400">Welcome back</span>
          </div>
          <h1 className="text-4xl font-bold text-beige-100 mb-4">
            Ready to debug, <span className="gradient-text">{user.username}</span>?
          </h1>
          <div ref={welcomeProximityRef} style={{ position: 'relative' }} className="cursor-default">
            <VariableProximity
              label="Track your progress, explore scenarios, and level up your engineering skills — one bug at a time."
              className="text-lg text-beige-400 max-w-2xl leading-relaxed block"
              fromFontVariationSettings="'wght' 400, 'opsz' 9"
              toFontVariationSettings="'wght' 800, 'opsz' 40"
              containerRef={welcomeProximityRef as React.RefObject<HTMLElement>}
              radius={200}
              falloff="ease"
            />
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10 animate-fade-in animation-delay-100">
          <div className="card-hover group">
            <div className="flex items-center justify-between mb-4">
              <div className="icon-primary">
                <Zap size={24} />
              </div>
              <span className="badge-primary">Today</span>
            </div>
            <p className="stat-value text-beige-100">{stats?.correct_count ?? 0}</p>
            <p className="stat-label">Exercises Done</p>
          </div>

          <div className="card-hover group">
            <div className="flex items-center justify-between mb-4">
              <div className="icon-secondary">
                <Flame size={24} />
              </div>
              <span className="badge-secondary">Streak</span>
            </div>
            <p className="stat-value text-beige-100">{stats?.total_attempts ?? 0}</p>
            <p className="stat-label">Total Attempts</p>
          </div>

          <div className="card-hover group">
            <div className="flex items-center justify-between mb-4">
              <div className="icon-primary">
                <Target size={24} />
              </div>
            </div>
            <p className="stat-value text-beige-100">{stats ? `${stats.accuracy_rate}%` : '0%'}</p>
            <p className="stat-label">Accuracy Rate</p>
          </div>

          <div className="card-hover group">
            <div className="flex items-center justify-between mb-4">
              <div className="icon-secondary">
                <Clock size={24} />
              </div>
            </div>
            <p className="stat-value text-beige-100">0h</p>
            <p className="stat-label">Time Trained</p>
          </div>
        </div>

        {/* Training Modes */}
        <div className="mb-10 animate-fade-in animation-delay-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-beige-100">Choose Your Mode</h2>
            <span className="text-beige-400 text-sm">Pick a challenge</span>
          </div>
          <div ref={modeProximityRef} style={{ position: 'relative' }} className="mb-6 cursor-default">
            <VariableProximity
              label="Each mode is designed to build specific engineering skills. Start where you are, grow to where you want to be."
              className="text-base text-beige-500 leading-relaxed block"
              fromFontVariationSettings="'wght' 400, 'opsz' 9"
              toFontVariationSettings="'wght' 800, 'opsz' 40"
              containerRef={modeProximityRef as React.RefObject<HTMLElement>}
              radius={200}
              falloff="ease"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Learning Mode */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="group card-glow hover:border-primary-500/30 transition-all duration-500 cursor-pointer"
              onClick={() => handleStartMode('Learning')}
            >
              <div className="flex items-start justify-between mb-6">
                <div className="icon-primary">
                  <BookOpen size={28} />
                </div>
                <span className="badge-primary">Beginner</span>
              </div>
              <h3 className="text-xl font-bold text-beige-100 mb-2 group-hover:text-primary-400 transition-colors">
                Learning Mode
              </h3>
              <p className="text-beige-400 mb-6 text-sm leading-relaxed">
                Guided exercises with explanations. Build your foundation with step-by-step tutorials.
              </p>
              <div className="flex items-center justify-between">
                <div className="text-beige-400 text-sm">
                  <span className="text-primary-400 font-medium">{stats?.mode_stats?.learning?.solved ?? 0}</span> / {stats?.mode_stats?.learning?.total ?? 7} completed
                </div>
                <button 
                  className="btn-primary py-2 px-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => { e.stopPropagation(); handleStartMode('Learning'); }}
                >
                  <Play size={16} /> Start
                </button>
              </div>
              <div className="mt-4 h-1 bg-dark-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full transition-all duration-700" style={{ width: `${stats?.mode_stats?.learning ? Math.round(stats.mode_stats.learning.solved / (stats.mode_stats.learning.total || 1) * 100) : 0}%` }} />
              </div>
            </motion.div>

            {/* Practice Mode */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="group card-glow hover:border-secondary-500/30 transition-all duration-500 cursor-pointer"
              onClick={() => handleStartMode('Practice')}
            >
              <div className="flex items-start justify-between mb-6">
                <div className="icon-secondary">
                  <Bug size={28} />
                </div>
                <span className="badge-secondary">Intermediate</span>
              </div>
              <h3 className="text-xl font-bold text-beige-100 mb-2 group-hover:text-secondary-400 transition-colors">
                Practice Mode
              </h3>
              <p className="text-beige-400 mb-6 text-sm leading-relaxed">
                Real bugs, no hand-holding. Debug actual production-like code scenarios.
              </p>
              <div className="flex items-center justify-between">
                <div className="text-beige-400 text-sm">
                  <span className="text-secondary-400 font-medium">{stats?.mode_stats?.practice?.solved ?? 0}</span> / {stats?.mode_stats?.practice?.total ?? 7} completed
                </div>
                <button 
                  className="btn-secondary py-2 px-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => { e.stopPropagation(); handleStartMode('Practice'); }}
                >
                  <Play size={16} /> Start
                </button>
              </div>
              <div className="mt-4 h-1 bg-dark-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-secondary-500 to-secondary-400 rounded-full transition-all duration-700" style={{ width: `${stats?.mode_stats?.practice ? Math.round(stats.mode_stats.practice.solved / (stats.mode_stats.practice.total || 1) * 100) : 0}%` }} />
              </div>
            </motion.div>

            {/* Challenge Mode - Accent Color */}
            <motion.div 
              whileHover={{ scale: 1.02, y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="group card-glow hover:border-accent-400/30 transition-all duration-500 cursor-pointer"
              onClick={() => handleStartMode('Challenge')}
            >
              <div className="flex items-start justify-between mb-6">
                <div className="icon-accent">
                  <Trophy size={28} />
                </div>
                <span className="badge-accent">Advanced</span>
              </div>
              <h3 className="text-xl font-bold text-beige-100 mb-2 group-hover:text-accent-400 transition-colors">
                Challenge Mode
              </h3>
              <p className="text-beige-400 mb-6 text-sm leading-relaxed">
                Timed challenges under pressure. Simulate real interview and on-call scenarios.
              </p>
              <div className="flex items-center justify-between">
                <div className="text-beige-400 text-sm">
                  <span className="text-accent-400 font-medium">{stats?.mode_stats?.challenge?.solved ?? 0}</span> / {stats?.mode_stats?.challenge?.total ?? 6} completed
                </div>
                <button 
                  className="btn-accent py-2 px-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => { e.stopPropagation(); handleStartMode('Challenge'); }}
                >
                  <Play size={16} /> Start
                </button>
              </div>
              <div className="mt-4 h-1 bg-dark-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-accent-400 to-accent-300 rounded-full transition-all duration-700" style={{ width: `${stats?.mode_stats?.challenge ? Math.round(stats.mode_stats.challenge.solved / (stats.mode_stats.challenge.total || 1) * 100) : 0}%` }} />
              </div>
            </motion.div>
          </div>
        </div>

        {/* Recent Activity & Quick Stats */}
        <div className="grid lg:grid-cols-3 gap-6 animate-fade-in animation-delay-300">
          {/* Recent Activity */}
          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-beige-100">Recent Activity</h3>
              <Link href="#" className="text-primary-400 hover:text-primary-300 text-sm font-medium flex items-center gap-1">
                View all <ChevronRight size={16} />
              </Link>
            </div>
            
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-dark-800/50 flex items-center justify-center mb-4">
                <Code2 className="text-dark-600" size={32} />
              </div>
              <h4 className="text-beige-200 font-medium mb-2">No activity yet</h4>
              <p className="text-beige-400 text-sm max-w-xs">
                Start your first exercise to begin tracking your progress here.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <h3 className="text-lg font-bold text-beige-100 mb-6">Quick Actions</h3>
            
            <div className="space-y-3">
              <motion.button 
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleQuickAction('practice')}
                className="w-full p-4 rounded-xl bg-dark-800/50 hover:bg-dark-800 border border-dark-700/30 hover:border-primary-500/30 transition-all duration-300 text-left flex items-center gap-4 group"
              >
                <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
                  <Zap className="text-primary-400" size={20} />
                </div>
                <div>
                  <p className="text-beige-100 font-medium group-hover:text-primary-400 transition-colors">Quick Practice</p>
                  <p className="text-beige-400 text-sm">Random bug challenge</p>
                </div>
              </motion.button>

              <motion.button 
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleQuickAction('progress')}
                className="w-full p-4 rounded-xl bg-dark-800/50 hover:bg-dark-800 border border-dark-700/30 hover:border-secondary-500/30 transition-all duration-300 text-left flex items-center gap-4 group"
              >
                <div className="w-10 h-10 rounded-xl bg-secondary-500/20 flex items-center justify-center">
                  <TrendingUp className="text-secondary-400" size={20} />
                </div>
                <div>
                  <p className="text-beige-100 font-medium group-hover:text-secondary-400 transition-colors">View Progress</p>
                  <p className="text-beige-400 text-sm">See your analytics</p>
                </div>
              </motion.button>

              <motion.button 
                whileHover={{ scale: 1.02, x: 4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleQuickAction('achievements')}
                className="w-full p-4 rounded-xl bg-dark-800/50 hover:bg-dark-800 border border-dark-700/30 hover:border-accent-400/30 transition-all duration-300 text-left flex items-center gap-4 group"
              >
                <div className="w-10 h-10 rounded-xl bg-accent-400/20 flex items-center justify-center">
                  <Award className="text-accent-400" size={20} />
                </div>
                <div>
                  <p className="text-beige-100 font-medium group-hover:text-accent-400 transition-colors">Achievements</p>
                  <p className="text-beige-400 text-sm">View your badges</p>
                </div>
              </motion.button>
            </div>
          </div>
        </div>


      </main>
    </div>
  );
}
