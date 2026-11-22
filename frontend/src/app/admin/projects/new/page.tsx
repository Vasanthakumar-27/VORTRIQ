'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi } from '@/lib/api';
import { ChevronLeft, Save, Shield } from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';
import toast from 'react-hot-toast';

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
const LANGUAGES = ['python', 'javascript', 'java', 'cpp'] as const;

export default function NewProjectPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    difficulty: 'beginner' as typeof DIFFICULTIES[number],
    language: 'python' as typeof LANGUAGES[number],
    entry_file: 'main.py',
    project_files: '{\n  "main.py": "# Write your code here\\n"\n}',
    expected_output: '',
    hint: '',
    explanation: '',
    bug_hints: '',
    skill_tags: '',
    order_index: 0,
    time_limit: '',
    is_active: true,
  });

  if (isLoading) {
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

    if (!form.title.trim() || !form.project_files.trim() || !form.expected_output.trim()) {
      toast.error('Title, project files and expected output are required');
      return;
    }

    // Validate project_files is valid JSON
    try {
      JSON.parse(form.project_files);
    } catch {
      toast.error('Project files must be valid JSON');
      return;
    }

    setSaving(true);
    try {
      // Parse comma-separated tags/hints into arrays then back to JSON strings
      const skillTagsArr = form.skill_tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const bugHintsArr = form.bug_hints
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        difficulty: form.difficulty,
        language: form.language,
        entry_file: form.entry_file.trim() || 'main.py',
        project_files: form.project_files,
        expected_output: form.expected_output.trim(),
        hint: form.hint.trim() || undefined,
        explanation: form.explanation.trim() || undefined,
        bug_hints: bugHintsArr.length ? JSON.stringify(bugHintsArr) : undefined,
        skill_tags: skillTagsArr.length ? JSON.stringify(skillTagsArr) : undefined,
        order_index: Number(form.order_index) || 0,
        time_limit: form.time_limit ? Number(form.time_limit) : undefined,
        is_active: form.is_active,
      };
      await adminApi.createProject(payload);
      toast.success('Project challenge created!');
      router.push('/admin');
    } catch {
      toast.error('Failed to create project challenge');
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
              <span className="text-blue-200/50 text-sm hidden sm:inline">/ Admin / New Project</span>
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
            <Shield size={13} className="text-blue-400" /><span className="text-xs font-medium text-blue-300">Admin Panel</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#E5E7EB]">New Project Challenge</h1>
          <p className="text-[#9CA3AF] text-sm mt-1">Create a multi-file project debugging challenge for users</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
          {/* Basic Info */}
          <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-xl p-6 space-y-4">
            <h2 className="text-[#9CA3AF] font-semibold text-xs uppercase tracking-wider">Basic Info</h2>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Title <span className="text-red-400">*</span></label>
              <input
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                placeholder="Fix the broken Todo App"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                rows={3}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50 resize-none"
                placeholder="Describe the project and what the user needs to fix…"
              />
            </div>

            <div className="grid md:grid-cols-4 gap-4">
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
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Entry File</label>
                <input
                  value={form.entry_file}
                  onChange={(e) => set('entry_file', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                  placeholder="main.py"
                />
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
                <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Skill Tags (comma-separated)</label>
                <input
                  value={form.skill_tags}
                  onChange={(e) => set('skill_tags', e.target.value)}
                  className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                  placeholder="debugging, loops, classes"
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
                  placeholder="e.g. 1800"
                />
              </div>
            </div>
          </div>

          {/* Project Files */}
          <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-xl p-6 space-y-4">
            <h2 className="text-[#9CA3AF] font-semibold text-xs uppercase tracking-wider">Project Files</h2>
            <p className="text-xs text-[#9CA3AF]/70">
              JSON object mapping filename → file content. Example: <code className="text-blue-300">&#123;&quot;main.py&quot;: &quot;# code&quot;, &quot;utils.py&quot;: &quot;# helpers&quot;&#125;</code>
            </p>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">project_files (JSON) <span className="text-red-400">*</span></label>
              <textarea
                value={form.project_files}
                onChange={(e) => set('project_files', e.target.value)}
                rows={15}
                className="w-full bg-[#0A0F1C] border border-[#1d3a6e]/40 rounded-lg px-3 py-2.5 text-sm text-[#E5E7EB] font-mono focus:outline-none focus:border-blue-500/50 resize-y"
                placeholder={'{\n  "main.py": "# buggy code here\\n",\n  "utils.py": "# helper file\\n"\n}'}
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
                placeholder="Exact stdout the entry file should produce after fixing bugs"
                required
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
                rows={2}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50 resize-none"
                placeholder="Check the loop condition in main.py…"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Per-file Bug Hints (one per line)</label>
              <textarea
                value={form.bug_hints}
                onChange={(e) => set('bug_hints', e.target.value)}
                rows={4}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50 resize-none"
                placeholder={"main.py line 5: wrong comparison operator\nutils.py line 12: missing return statement"}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Explanation (shown on solve)</label>
              <textarea
                value={form.explanation}
                onChange={(e) => set('explanation', e.target.value)}
                rows={4}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2 text-sm text-[#E5E7EB] focus:outline-none focus:border-blue-500/50 resize-none"
                placeholder="The bug was an off-by-one error on line 5…"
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
              {saving ? 'Creating…' : 'Create Project'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
