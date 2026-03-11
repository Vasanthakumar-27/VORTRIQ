'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi } from '@/lib/api';
import { ChevronLeft, Save, Shield } from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';
import toast from 'react-hot-toast';

const MODES = ['learning', 'practice', 'challenge'] as const;
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
const LANGUAGES = ['python', 'javascript', 'java', 'cpp'] as const;

export default function EditScenarioPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const scenarioId = Number(params.id);

  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    buggy_code: '',
    expected_output: '',
    bug_type: '',
    scenario_type: 'debugging',
    mode: 'practice' as typeof MODES[number],
    difficulty: 'beginner' as typeof DIFFICULTIES[number],
    language: 'python' as typeof LANGUAGES[number],
    hint: '',
    explanation: '',
    order_index: 0,
    time_limit: '',
    test_cases: '',
    is_active: true,
  });

  useEffect(() => {
    if (!isLoading && user?.is_admin && scenarioId) {
      adminApi.getScenario(scenarioId)
        .then((s) => {
          setForm({
            title: s.title,
            description: s.description ?? '',
            buggy_code: s.buggy_code,
            expected_output: s.expected_output,
            bug_type: s.bug_type,
            scenario_type: s.scenario_type ?? 'debugging',
            mode: s.mode as typeof MODES[number],
            difficulty: s.difficulty as typeof DIFFICULTIES[number],
            language: (s.language ?? 'python') as typeof LANGUAGES[number],
            hint: s.hint ?? '',
            explanation: s.explanation ?? '',
            order_index: s.order_index,
            time_limit: s.time_limit != null ? String(s.time_limit) : '',
            test_cases: s.test_cases ?? '',
            is_active: s.is_active,
          });
        })
        .catch(() => {
          toast.error('Failed to load scenario');
          router.push('/admin');
        })
        .finally(() => setFetching(false));
    } else if (!isLoading) {
      setFetching(false);
    }
  }, [isLoading, user, scenarioId, router]);

  if (isLoading || fetching) {
    return (
      <div className="min-h-screen bg-[#0A0F1C] flex items-center justify-center">
        <VortLoader size="lg" />
      </div>
    );
  }
  if (!user?.is_admin) {
    router.push('/dashboard');
    return null;
  }

  const set = (field: string, value: string | number | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.buggy_code.trim() || !form.expected_output.trim() || !form.bug_type.trim()) {
      toast.error('Title, buggy code, expected output and bug type are required');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: form.title.trim(),
        description: form.description.trim(),
        buggy_code: form.buggy_code,
        expected_output: form.expected_output.trim(),
        bug_type: form.bug_type.trim(),
        scenario_type: form.scenario_type || 'debugging',
        mode: form.mode,
        difficulty: form.difficulty,
        language: form.language,
        hint: form.hint.trim() || null,
        explanation: form.explanation.trim() || null,
        order_index: Number(form.order_index) || 0,
        time_limit: form.time_limit ? Number(form.time_limit) : null,
        test_cases: form.test_cases.trim() || null,
        is_active: form.is_active,
      };
      await adminApi.updateScenario(scenarioId, payload);
      toast.success('Scenario updated!');
      router.push('/admin');
    } catch {
      toast.error('Failed to update scenario');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0F1C]">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-[700px] h-[500px] -top-64 -left-64 bg-[#0D4475]/15 rounded-full blur-3xl" />
      </div>

      {/* Nav */}
      <nav className="bg-[#0D4475] border-b border-blue-900/50 sticky top-0 z-50 shadow-lg shadow-blue-950/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center"><Shield size={18} className="text-white" /></div>
                <span className="text-xl font-bold text-white tracking-tight">VORTRIQ</span>
              </Link>
              <span className="text-blue-200/50 text-sm hidden sm:inline">/ Admin / Edit Scenario</span>
            </div>
            <Link href="/admin" className="flex items-center gap-1 text-sm text-blue-100 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-blue-800/40">
              <ChevronLeft size={14} /> Admin Panel
            </Link>
          </div>
        </div>
      </nav>

      <main className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-900/30 border border-blue-700/30 mb-4">
            <Shield size={13} className="text-blue-400" />
            <span className="text-xs font-medium text-blue-300">Admin Panel</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#E5E7EB]">Edit Scenario</h1>
          <p className="text-[#9CA3AF] text-sm mt-1">ID #{scenarioId} — {form.title}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
          {/* Basic Info */}
          <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-xl p-6 space-y-4">
            <h2 className="text-[#9CA3AF] font-semibold text-xs uppercase tracking-wider">Basic Info</h2>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Title <span className="text-red-400">*</span></label>
                <input
                  value={form.title}
                  onChange={(e) => set('title', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Bug Type <span className="text-red-400">*</span></label>
                <input
                  value={form.bug_type}
                  onChange={(e) => set('bug_type', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={3}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50 resize-none"
              />
            </div>

            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Mode</label>
                <select
                  value={form.mode}
                  onChange={(e) => set('mode', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                >
                  {MODES.map((m) => <option key={m} value={m} className="bg-[#0A0F1C] capitalize">{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={(e) => set('difficulty', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                >
                  {DIFFICULTIES.map((d) => <option key={d} value={d} className="bg-[#0A0F1C] capitalize">{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Language</label>
                <select
                  value={form.language}
                  onChange={(e) => set('language', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                >
                  {LANGUAGES.map((l) => <option key={l} value={l} className="bg-[#0A0F1C]">{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Order Index</label>
                <input
                  type="number"
                  value={form.order_index}
                  onChange={(e) => set('order_index', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                  min={0}
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Scenario Type</label>
                <input
                  value={form.scenario_type}
                  onChange={(e) => set('scenario_type', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Time Limit (seconds, optional)</label>
                <input
                  type="number"
                  value={form.time_limit}
                  onChange={(e) => set('time_limit', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                  min={0}
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => set('is_active', e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-500"
                />
                <span className="text-sm text-[#9CA3AF]">Active (visible to users)</span>
              </label>
            </div>
          </div>

          {/* Code */}
          <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-xl p-6 space-y-4">
            <h2 className="text-[#9CA3AF] font-semibold text-xs uppercase tracking-wider">Code</h2>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Buggy Code <span className="text-red-400">*</span></label>
              <textarea
                value={form.buggy_code}
                onChange={(e) => set('buggy_code', e.target.value)}
                rows={12}
                className="w-full bg-[#0A0F1C] border border-[#1d3a6e]/40 rounded-lg px-3 py-2.5 text-sm text-[#E5E7EB] font-mono focus:outline-none focus:border-blue-500/50 resize-y"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Expected Output <span className="text-red-400">*</span></label>
              <textarea
                value={form.expected_output}
                onChange={(e) => set('expected_output', e.target.value)}
                rows={4}
                className="w-full bg-[#0A0F1C] border border-[#1d3a6e]/40 rounded-lg px-3 py-2.5 text-sm text-[#E5E7EB] font-mono focus:outline-none focus:border-blue-500/50 resize-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Test Cases (JSON, optional)</label>
              <textarea
                value={form.test_cases}
                onChange={(e) => set('test_cases', e.target.value)}
                rows={4}
                className="w-full bg-[#0A0F1C] border border-[#1d3a6e]/40 rounded-lg px-3 py-2.5 text-sm text-[#9CA3AF] font-mono focus:outline-none focus:border-blue-500/50 resize-none"
                placeholder='[{"input": "", "expected": "Hello, World!"}]'
              />
            </div>
          </div>

          {/* Guidance */}
          <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-xl p-6 space-y-4">
            <h2 className="text-[#9CA3AF] font-semibold text-xs uppercase tracking-wider">Guidance (optional)</h2>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Hint</label>
              <textarea
                value={form.hint}
                onChange={(e) => set('hint', e.target.value)}
                rows={3}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Explanation (shown on solve)</label>
              <textarea
                value={form.explanation}
                onChange={(e) => set('explanation', e.target.value)}
                rows={4}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50 resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <Link href="/admin" className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg border border-[#1d3a6e]/50 text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-blue-900/20 transition-colors">
              <ChevronLeft size={14} /> Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? <VortLoader size="sm" /> : <Save size={16} />}
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
