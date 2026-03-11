'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { skillsApi } from '@/lib/api';
import { SkillStats } from '@/types';

const SKILL_CONFIG = [
  {
    key: 'debugging' as keyof SkillStats,
    label: 'Debugging',
    icon: '🐛',
    color: '#a78bfa',
    desc: 'Ability to identify and fix bugs in code',
  },
  {
    key: 'algorithm_thinking' as keyof SkillStats,
    label: 'Algorithm Thinking',
    icon: '🧠',
    color: '#34d399',
    desc: 'Solving advanced algorithmic challenges',
  },
  {
    key: 'system_design' as keyof SkillStats,
    label: 'System Design',
    icon: '🏗️',
    color: '#60a5fa',
    desc: 'Designing and debugging multi-file projects',
  },
  {
    key: 'performance_optimization' as keyof SkillStats,
    label: 'Performance',
    icon: '⚡',
    color: '#fbbf24',
    desc: 'Optimizing code for speed and efficiency',
  },
];

export default function SkillsPage() {
  const [skills, setSkills] = useState<SkillStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    skillsApi
      .getMySkills()
      .then(setSkills)
      .catch(() => setError('Failed to load skill data'))
      .finally(() => setLoading(false));
  }, []);

  const radarData = skills
    ? SKILL_CONFIG.map((s) => ({
        skill: s.label,
        value: Math.round(skills[s.key] as number),
        fullMark: 100,
      }))
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-white">
      {/* Header */}
      <div className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-gradient-to-r from-violet-600/10 via-fuchsia-600/8 to-indigo-600/10 pointer-events-none" />
        <div className="max-w-5xl mx-auto px-6 py-12">
          <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="text-violet-400 text-sm font-semibold tracking-widest uppercase mb-2">Analytics</p>
            <h1 className="text-4xl font-black tracking-tight mb-2">Skill Radar</h1>
            <p className="text-gray-400 text-sm">Your proficiency breakdown across core engineering skills.</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12">
        {loading && (
          <div className="flex items-center justify-center h-64">
            <motion.div
              className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full"
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
            />
          </div>
        )}

        {!loading && error && (
          <div className="text-center text-red-400 py-20">{error}</div>
        )}

        {!loading && !error && skills && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            {/* Radar chart */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, type: 'spring', stiffness: 200 }}
              className="bg-white/[0.04] border border-white/10 rounded-3xl p-6 flex flex-col items-center"
            >
              <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">Skill Overview</h2>
              <ResponsiveContainer width="100%" height={320}>
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
                  <PolarGrid stroke="rgba(255,255,255,0.08)" />
                  <PolarAngleAxis
                    dataKey="skill"
                    tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#1f2937',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8,
                      color: '#e5e7eb',
                      fontSize: 12,
                    }}
                    formatter={(val) => [`${val ?? 0}%`, 'Score']}
                  />
                  <Radar
                    name="Skills"
                    dataKey="value"
                    stroke="#7c3aed"
                    fill="#7c3aed"
                    fillOpacity={0.25}
                    animationBegin={200}
                    animationDuration={800}
                    dot={{ r: 4, fill: '#a78bfa' }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Skill cards */}
            <div className="space-y-4">
              {SKILL_CONFIG.map((s, i) => {
                const value = Math.round(skills[s.key] as number);
                return (
                  <motion.div
                    key={s.key}
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 + 0.2, type: 'spring', stiffness: 240, damping: 22 }}
                    className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{s.icon}</span>
                        <div>
                          <p className="text-sm font-bold text-white">{s.label}</p>
                          <p className="text-[11px] text-gray-500">{s.desc}</p>
                        </div>
                      </div>
                      <span className="text-xl font-black" style={{ color: s.color }}>
                        {value}%
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: s.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${value}%` }}
                        transition={{ delay: i * 0.1 + 0.4, duration: 0.8, ease: 'easeOut' }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Summary stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4"
            >
              {[
                { label: 'Scenario Attempts', value: skills.total_attempts, icon: '📋' },
                { label: 'Project Attempts', value: skills.project_attempts, icon: '🗂️' },
                {
                  label: 'Overall Score',
                  value: `${Math.round(
                    (skills.debugging + skills.algorithm_thinking + skills.system_design + skills.performance_optimization) / 4
                  )}%`,
                  icon: '🏆',
                },
                {
                  label: 'XP Tier',
                  value: (() => {
                    const avg = (skills.debugging + skills.algorithm_thinking + skills.system_design + skills.performance_optimization) / 4;
                    if (avg >= 80) return 'Expert';
                    if (avg >= 60) return 'Advanced';
                    if (avg >= 40) return 'Intermediate';
                    return 'Beginner';
                  })(),
                  icon: '⭐',
                },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.65 + i * 0.07 }}
                  className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 text-center"
                >
                  <div className="text-2xl mb-2">{stat.icon}</div>
                  <div className="text-xl font-black text-white">{stat.value}</div>
                  <div className="text-[11px] text-gray-500 mt-1">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
