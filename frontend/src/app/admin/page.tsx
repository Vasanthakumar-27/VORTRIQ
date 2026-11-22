'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi, feedbackApi } from '@/lib/api';
import { ScenarioAdminDetail, AdminUser, AdminAnalytics, ImportResult, ProjectChallengeDetail, FeedbackItem } from '@/types';
import {
  ChevronRight, Plus, Pencil, Trash2, Shield,
  CheckCircle2, XCircle, Users, BarChart2, Upload,
  RefreshCw, Ban, RotateCcw, TrendingUp, Globe, MessageSquare, FolderOpen,
  Languages, FolderSync,
} from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';
import toast from 'react-hot-toast';

type Tab = 'problems' | 'projects' | 'users' | 'analytics' | 'import' | 'feedback';

export default function AdminPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('problems');

  // Problems state
  const [scenarios, setScenarios] = useState<ScenarioAdminDetail[]>([]);
  const [loadingScenarios, setLoadingScenarios] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  // Users state
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Analytics state
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Import state
  const [importJson, setImportJson] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importingContent, setImportingContent] = useState(false);
  const [contentImportResult, setContentImportResult] = useState<ImportResult | null>(null);
  const [settingLanguages, setSettingLanguages] = useState(false);

  // Projects state
  const [projects, setProjects] = useState<ProjectChallengeDetail[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectDeleteConfirm, setProjectDeleteConfirm] = useState<number | null>(null);

  // Feedback state
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItem[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<string>('');
  const [updatingFeedback, setUpdatingFeedback] = useState<number | null>(null);

  // ── Auth guard ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user?.is_admin)) router.push('/dashboard');
  }, [isLoading, isAuthenticated, user, router]);

  // ── Data loaders ─────────────────────────────────────────────────────────
  const loadScenarios = useCallback(() => {
    setLoadingScenarios(true);
    adminApi.listScenarios()
      .then(setScenarios)
      .catch(() => toast.error('Failed to load scenarios'))
      .finally(() => setLoadingScenarios(false));
  }, []);

  const loadUsers = useCallback(() => {
    setLoadingUsers(true);
    adminApi.listUsers()
      .then(setUsers)
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoadingUsers(false));
  }, []);

  const loadAnalytics = useCallback(() => {
    setLoadingAnalytics(true);
    adminApi.getAnalytics()
      .then(setAnalytics)
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoadingAnalytics(false));
  }, []);

  const loadProjects = useCallback(() => {
    setLoadingProjects(true);
    adminApi.listProjects()
      .then(setProjects)
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoadingProjects(false));
  }, []);

  const loadFeedback = useCallback(() => {
    setLoadingFeedback(true);
    feedbackApi.adminGetAll(feedbackStatusFilter || undefined)
      .then(setFeedbackItems)
      .catch(() => toast.error('Failed to load feedback'))
      .finally(() => setLoadingFeedback(false));
  }, [feedbackStatusFilter]);

  useEffect(() => {
    if (!isAuthenticated || !user?.is_admin) return;
    if (activeTab === 'problems') loadScenarios();
    else if (activeTab === 'users') loadUsers();
    else if (activeTab === 'analytics') loadAnalytics();
    else if (activeTab === 'projects') loadProjects();
    else if (activeTab === 'feedback') loadFeedback();
  }, [activeTab, isAuthenticated, user, loadScenarios, loadUsers, loadAnalytics, loadProjects, loadFeedback]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleDelete = async (id: number) => {
    try {
      await adminApi.deleteScenario(id);
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      toast.success('Scenario deactivated');
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handleBan = async (userId: number) => {
    try {
      const res = await adminApi.banUser(userId);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, is_active: res.is_active } : u));
      toast.success(res.is_active ? 'User unbanned' : 'User banned');
    } catch {
      toast.error('Action failed');
    }
  };

  const handleResetAttempts = async (userId: number) => {
    try {
      const res = await adminApi.resetAttempts(userId);
      toast.success(`Reset ${res.deleted_attempts} attempts`);
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, total_xp: 0, current_streak: 0 } : u));
    } catch {
      toast.error('Reset failed');
    }
  };

  const handleImport = async () => {
    let problems: object[];
    try {
      const parsed = JSON.parse(importJson);
      problems = Array.isArray(parsed) ? parsed : parsed.problems;
      if (!Array.isArray(problems)) throw new Error('Expected an array or { problems: [...] }');
    } catch (err) {
      toast.error(`Invalid JSON: ${(err as Error).message}`);
      return;
    }
    setImporting(true);
    try {
      const result = await adminApi.importProblems(problems);
      setImportResult(result);
      toast.success(`Imported ${result.imported} problem(s)`);
    } catch {
      toast.error('Import failed');
    } finally {
      setImporting(false);
    }
  };

  const handleImportContent = async () => {
    setImportingContent(true);
    setContentImportResult(null);
    try {
      const result = await adminApi.importFromContent();
      setContentImportResult(result);
      toast.success(`Imported ${result.imported} problem(s) from content files`);
    } catch {
      toast.error('Content import failed');
    } finally {
      setImportingContent(false);
    }
  };

  const handleSetAllLanguages = async () => {
    setSettingLanguages(true);
    try {
      const result = await adminApi.setAllLanguages('["python","javascript","java","cpp"]');
      toast.success(`Enabled all 4 languages on ${result.updated} scenario(s)`);
    } catch {
      toast.error('Failed to update languages');
    } finally {
      setSettingLanguages(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    try {
      await adminApi.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      toast.success('Project deactivated');
    } catch {
      toast.error('Delete failed');
    } finally {
      setProjectDeleteConfirm(null);
    }
  };

  const handleFeedbackUpdate = async (id: number, status: string, adminNote?: string) => {
    setUpdatingFeedback(id);
    try {
      const updated = await feedbackApi.adminUpdate(id, { status, admin_note: adminNote });
      setFeedbackItems((prev) => prev.map((f) => f.id === id ? updated : f));
      toast.success('Feedback updated');
    } catch {
      toast.error('Update failed');
    } finally {
      setUpdatingFeedback(null);
    }
  };

  // ── Loading guard ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0A0F1C] flex items-center justify-center">
        <VortLoader size="lg" />
      </div>
    );
  }
  if (!isAuthenticated || !user?.is_admin) return null;

  const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'problems', label: 'Problems', icon: <Pencil size={14} /> },
    { key: 'projects', label: 'Projects', icon: <FolderOpen size={14} /> },
    { key: 'users', label: 'Users', icon: <Users size={14} /> },
    { key: 'analytics', label: 'Analytics', icon: <BarChart2 size={14} /> },
    { key: 'import', label: 'Import', icon: <Upload size={14} /> },
    { key: 'feedback', label: 'Feedback', icon: <MessageSquare size={14} /> },
  ];

  return (
    <div className="min-h-screen bg-[#0A0F1C] overflow-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-96 h-96 -top-48 -left-48 bg-[#0D4475]/15 rounded-full blur-3xl" />
        <div className="absolute w-80 h-80 bottom-0 right-1/4 bg-[#0D4475]/10 rounded-full blur-3xl" />
      </div>

      {/* Nav */}
      <nav className="bg-[#0D4475] border-b border-blue-900/50 sticky top-0 z-50 shadow-lg shadow-blue-950/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center"><Shield size={18} className="text-white" /></div>
                <span className="text-xl font-bold text-white tracking-tight">VORTRIQ</span>
              </Link>
              <span className="text-blue-200/50 text-sm hidden sm:inline">/ Admin</span>
            </div>
            <Link href="/dashboard" className="flex items-center gap-1 text-sm text-blue-100 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-blue-800/40">
              Dashboard <ChevronRight size={14} />
            </Link>
            <Link href="/admin/import-scenarios" className="flex items-center gap-1 text-sm text-blue-100 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-blue-800/40 bg-blue-800/20 border border-blue-700/50">
              <Upload size={14} /> Upload Scenarios
            </Link>
          </div>
        </div>
      </nav>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0D4475]/30 border border-[#0D4475]/60 mb-4">
            <Shield size={13} className="text-blue-300" />
            <span className="text-xs font-medium text-blue-300">Admin Panel</span>
          </div>
          <h1 className="text-4xl font-extrabold text-[#E5E7EB]">Platform Management</h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl bg-[#111827]/80 border border-[#1d3a6e]/30 w-fit">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === t.key
                  ? 'bg-[#0D4475] text-white shadow'
                  : 'text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#0D4475]/20'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* ── PROBLEMS TAB ─────────────────────────────────────────────────── */}
        {activeTab === 'problems' && (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[#9CA3AF] text-sm">
                {scenarios.filter((s) => s.is_active !== false).length} active / {scenarios.length} total
              </p>
              <div className="flex gap-2">
                <button onClick={loadScenarios} className="flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#0D4475]/20 font-medium py-2 px-4 rounded-xl transition-all duration-200">
                  <RefreshCw size={13} /> Refresh
                </button>
                <Link href="/admin/scenarios/new" className="btn-primary flex items-center gap-2 text-sm">
                  <Plus size={14} /> New Scenario
                </Link>
              </div>
            </div>

            {loadingScenarios ? (
              <div className="flex justify-center py-20"><VortLoader size="md" /></div>
            ) : (
              <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#1d3a6e]/40">
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Title</th>
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Mode</th>
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Difficulty</th>
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Language</th>
                        <th className="text-center px-4 py-3 text-[#9CA3AF] font-medium">Active</th>
                        <th className="text-right px-4 py-3 text-[#9CA3AF] font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scenarios.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-[#9CA3AF]/70">
                            No scenarios yet. Create your first one!
                          </td>
                        </tr>
                      ) : (
                        scenarios.map((s) => (
                          <tr key={s.id} className="border-b border-[#1d3a6e]/20 hover:bg-[#0D4475]/10 transition-colors">
                            <td className="px-4 py-3">
                              <p className="text-[#E5E7EB] font-medium">{s.title}</p>
                              <p className="text-[#9CA3AF]/70 text-xs truncate max-w-xs">{s.description}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-xs px-2 py-0.5 rounded-full bg-[#0D4475]/20 text-blue-300 border border-[#0D4475]/40 capitalize">
                                {s.mode}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${
                                s.difficulty === 'beginner' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                                s.difficulty === 'intermediate' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                                'bg-red-500/20 text-red-400 border-red-500/30'
                              }`}>
                                {s.difficulty}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[#9CA3AF] text-xs capitalize">{s.language ?? 'python'}</td>
                            <td className="px-4 py-3 text-center">
                              {s.is_active !== false
                                ? <CheckCircle2 size={16} className="text-green-400 mx-auto" />
                                : <XCircle size={16} className="text-[#9CA3AF]/40 mx-auto" />}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-2">
                                <Link
                                  href={`/admin/scenarios/${s.id}/edit`}
                                  className="p-1.5 rounded-lg hover:bg-[#0D4475]/20 text-[#9CA3AF] hover:text-[#E5E7EB] transition-colors"
                                  title="Edit"
                                >
                                  <Pencil size={14} />
                                </Link>
                                {deleteConfirm === s.id ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={() => handleDelete(s.id)}
                                      className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      onClick={() => setDeleteConfirm(null)}
                                      className="text-xs px-2 py-1 rounded bg-[#1d3a6e]/40 text-[#9CA3AF] hover:bg-[#1d3a6e]/60 transition-colors"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setDeleteConfirm(s.id)}
                                    className="p-1.5 rounded-lg hover:bg-[#0D4475]/20 text-[#9CA3AF]/70 hover:text-[#EF4444] transition-colors"
                                    title="Deactivate"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <p className="mt-4 text-xs text-[#9CA3AF]/50">
              Deactivating a scenario hides it from users but preserves all submission history.
            </p>
          </div>
        )}

        {/* ── USERS TAB ────────────────────────────────────────────────────── */}
        {activeTab === 'users' && (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[#9CA3AF] text-sm">{users.length} users</p>
              <button onClick={loadUsers} className="flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#0D4475]/20 font-medium py-2 px-4 rounded-xl transition-all duration-200">
                <RefreshCw size={13} /> Refresh
              </button>
            </div>

            {loadingUsers ? (
              <div className="flex justify-center py-20"><VortLoader size="md" /></div>
            ) : (
              <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#1d3a6e]/40">
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">User</th>
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Email</th>
                        <th className="text-center px-4 py-3 text-[#9CA3AF] font-medium">XP</th>
                        <th className="text-center px-4 py-3 text-[#9CA3AF] font-medium">Streak</th>
                        <th className="text-center px-4 py-3 text-[#9CA3AF] font-medium">Status</th>
                        <th className="text-right px-4 py-3 text-[#9CA3AF] font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-[#9CA3AF]/70">No users found.</td>
                        </tr>
                      ) : (
                        users.map((u) => (
                          <tr key={u.id} className="border-b border-[#1d3a6e]/20 hover:bg-[#0D4475]/10 transition-colors">
                            <td className="px-4 py-3">
                              <p className="text-[#E5E7EB] font-medium">{u.username}</p>
                              {u.is_admin && (
                                <span className="text-xs text-[#F59E0B]">Admin</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-[#9CA3AF] text-xs">{u.email}</td>
                            <td className="px-4 py-3 text-center text-[#E5E7EB]">{u.total_xp}</td>
                            <td className="px-4 py-3 text-center text-[#E5E7EB]">{u.current_streak}🔥</td>
                            <td className="px-4 py-3 text-center">
                              {u.is_active
                                ? <CheckCircle2 size={15} className="text-green-400 mx-auto" aria-label="Active" />
                                : <Ban size={15} className="text-red-400 mx-auto" aria-label="Banned" />}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleBan(u.id)}
                                  disabled={u.id === user?.id}
                                  className={`p-1.5 rounded-lg transition-colors text-xs flex items-center gap-1 ${
                                    u.is_active
                                      ? 'hover:bg-red-500/20 text-[#9CA3AF]/70 hover:text-[#EF4444]'
                                      : 'hover:bg-green-500/20 text-[#9CA3AF]/70 hover:text-green-400'
                                  } disabled:opacity-30 disabled:cursor-not-allowed`}
                                  title={u.is_active ? 'Ban user' : 'Unban user'}
                                >
                                  <Ban size={13} /> {u.is_active ? 'Ban' : 'Unban'}
                                </button>
                                <button
                                  onClick={() => handleResetAttempts(u.id)}
                                  className="p-1.5 rounded-lg hover:bg-yellow-500/20 text-[#9CA3AF]/70 hover:text-[#F59E0B] transition-colors text-xs flex items-center gap-1"
                                  title="Reset all attempts"
                                >
                                  <RotateCcw size={13} /> Reset
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── ANALYTICS TAB ────────────────────────────────────────────────── */}
        {activeTab === 'analytics' && (
          <div className="animate-fade-in space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-[#9CA3AF] text-sm">Platform overview</p>
              <button onClick={loadAnalytics} className="flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#0D4475]/20 font-medium py-2 px-4 rounded-xl transition-all duration-200">
                <RefreshCw size={13} /> Refresh
              </button>
            </div>

            {loadingAnalytics || !analytics ? (
              <div className="flex justify-center py-20"><VortLoader size="md" /></div>
            ) : (
              <>
                {/* Stat cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Users', value: analytics.total_users, icon: <Users size={20} className="text-[#2563EB]" /> },
                    { label: 'Active (30d)', value: analytics.active_users, icon: <TrendingUp size={20} className="text-green-400" /> },
                    { label: 'Problems', value: scenarios.length || '—', icon: <Pencil size={20} className="text-[#F59E0B]" /> },
                    { label: 'Languages', value: Object.keys(analytics.language_distribution).length, icon: <Globe size={20} className="text-[#2563EB]" /> },
                  ].map((card) => (
                    <div key={card.label} className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-4 flex items-center gap-3">
                      {card.icon}
                      <div>
                        <p className="text-2xl font-bold text-[#E5E7EB]">{card.value}</p>
                        <p className="text-xs text-[#9CA3AF]/70">{card.label}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Most solved */}
                  <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-5">
                    <h3 className="text-[#E5E7EB] font-semibold mb-3 flex items-center gap-2">
                      <TrendingUp size={15} className="text-green-400" /> Most Solved
                    </h3>
                    {analytics.most_solved.length === 0 ? (
                      <p className="text-[#9CA3AF]/70 text-sm">No data yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {analytics.most_solved.map((item, i) => (
                          <li key={i} className="flex items-center justify-between text-sm">
                            <span className="text-[#E5E7EB] truncate max-w-[200px]">{item.title}</span>
                            <span className="text-green-400 font-medium ml-2">{item.count}×</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Hardest */}
                  <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-5">
                    <h3 className="text-[#E5E7EB] font-semibold mb-3 flex items-center gap-2">
                      <BarChart2 size={15} className="text-[#EF4444]" /> Hardest Problems
                    </h3>
                    {analytics.hardest.length === 0 ? (
                      <p className="text-[#9CA3AF]/70 text-sm">No data yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {analytics.hardest.map((item, i) => (
                          <li key={i} className="flex items-center justify-between text-sm">
                            <span className="text-[#E5E7EB] truncate max-w-[200px]">{item.title}</span>
                            <span className="text-[#EF4444] font-medium ml-2">{Math.round(item.pass_rate * 100)}%</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Language distribution */}
                  <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-5">
                    <h3 className="text-[#E5E7EB] font-semibold mb-3 flex items-center gap-2">
                      <Globe size={15} className="text-[#2563EB]" /> Language Distribution
                    </h3>
                    {Object.keys(analytics.language_distribution).length === 0 ? (
                      <p className="text-[#9CA3AF]/70 text-sm">No data yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {Object.entries(analytics.language_distribution).map(([lang, count]) => (
                          <li key={lang} className="flex items-center justify-between text-sm">
                            <span className="text-[#E5E7EB] capitalize">{lang}</span>
                            <span className="text-[#2563EB] font-medium">{count} scenario{count !== 1 ? 's' : ''}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── PROJECTS TAB ─────────────────────────────────────────────────── */}
        {activeTab === 'projects' && (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[#9CA3AF] text-sm">
                {projects.filter((p) => p.is_active).length} active / {projects.length} total
              </p>
              <div className="flex gap-2">
                <button onClick={loadProjects} className="flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#0D4475]/20 font-medium py-2 px-4 rounded-xl transition-all duration-200">
                  <RefreshCw size={13} /> Refresh
                </button>
                <Link href="/admin/projects/new" className="btn-primary flex items-center gap-2 text-sm">
                  <Plus size={14} /> New Project
                </Link>
              </div>
            </div>

            {loadingProjects ? (
              <div className="flex justify-center py-20"><VortLoader size="md" /></div>
            ) : (
              <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#1d3a6e]/40">
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Title</th>
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Difficulty</th>
                        <th className="text-left px-4 py-3 text-[#9CA3AF] font-medium">Language</th>
                        <th className="text-center px-4 py-3 text-[#9CA3AF] font-medium">Files</th>
                        <th className="text-center px-4 py-3 text-[#9CA3AF] font-medium">Active</th>
                        <th className="text-right px-4 py-3 text-[#9CA3AF] font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-[#9CA3AF]/70">
                            No project challenges yet.
                          </td>
                        </tr>
                      ) : (
                        projects.map((p) => {
                          const fileCount = (() => {
                            try { return Object.keys(JSON.parse(p.project_files || '{}')).length; }
                            catch { return '?'; }
                          })();
                          return (
                            <tr key={p.id} className="border-b border-[#1d3a6e]/20 hover:bg-[#0D4475]/10 transition-colors">
                              <td className="px-4 py-3">
                                <p className="text-[#E5E7EB] font-medium">{p.title}</p>
                                <p className="text-[#9CA3AF]/70 text-xs truncate max-w-xs">{p.description}</p>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${
                                  p.difficulty === 'beginner' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                                  p.difficulty === 'intermediate' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                                  'bg-red-500/20 text-red-400 border-red-500/30'
                                }`}>
                                  {p.difficulty}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-[#9CA3AF] text-xs capitalize">{p.language}</td>
                              <td className="px-4 py-3 text-center text-[#E5E7EB] text-xs">{fileCount}</td>
                              <td className="px-4 py-3 text-center">
                                {p.is_active
                                  ? <CheckCircle2 size={16} className="text-green-400 mx-auto" />
                                  : <XCircle size={16} className="text-[#9CA3AF]/40 mx-auto" />}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-2">
                                  <Link
                                    href={`/admin/projects/${p.id}/edit`}
                                    className="p-1.5 rounded-lg hover:bg-[#0D4475]/20 text-[#9CA3AF] hover:text-[#E5E7EB] transition-colors"
                                    title="Edit"
                                  >
                                    <Pencil size={14} />
                                  </Link>
                                  {projectDeleteConfirm === p.id ? (
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => handleDeleteProject(p.id)}
                                        className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                                      >
                                        Confirm
                                      </button>
                                      <button
                                        onClick={() => setProjectDeleteConfirm(null)}
                                        className="text-xs px-2 py-1 rounded bg-[#1d3a6e]/40 text-[#9CA3AF] hover:bg-[#1d3a6e]/60 transition-colors"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => setProjectDeleteConfirm(p.id)}
                                    className="p-1.5 rounded-lg hover:bg-[#0D4475]/20 text-[#9CA3AF]/70 hover:text-[#EF4444] transition-colors"
                                      title="Deactivate"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── IMPORT TAB ───────────────────────────────────────────────────── */}
        {activeTab === 'import' && (
          <div className="animate-fade-in max-w-2xl space-y-6">

            {/* ── Section 1: Import from server content files ── */}
            <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-[#E5E7EB] font-semibold flex items-center gap-2 mb-1">
                  <FolderSync size={16} className="text-blue-400" /> Import from Content Files
                </h3>
                <p className="text-[#9CA3AF] text-xs">
                  Reads <code className="text-blue-300">/content/learning_questions.json</code>,{' '}
                  <code className="text-blue-300">practice_questions.json</code> &amp;{' '}
                  <code className="text-blue-300">challenge_questions.json</code> from the server.
                  Skips titles that already exist. Enables Python, JavaScript, Java &amp; C++ on every scenario.
                </p>
              </div>
              <button
                onClick={handleImportContent}
                disabled={importingContent}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-colors disabled:opacity-50 text-sm"
              >
                {importingContent ? <VortLoader size="sm" /> : <FolderSync size={16} />}
                {importingContent ? 'Importing…' : 'Import All from /content/ (185 problems)'}
              </button>
              {contentImportResult && (
                <div className={`p-4 rounded-xl border text-sm space-y-1.5 ${
                  contentImportResult.errors.filter(e => !e.startsWith('Skipped')).length === 0
                    ? 'bg-green-500/10 border-green-500/30 text-green-300'
                    : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300'
                }`}>
                  <p className="font-semibold">✓ Imported {contentImportResult.imported} problem(s)</p>
                  {contentImportResult.errors.map((err, i) => (
                    <p key={i} className={`text-xs font-mono ${err.startsWith('Skipped') ? 'text-[#9CA3AF]' : 'text-red-400'}`}>{err}</p>
                  ))}
                </div>
              )}
            </div>

            {/* ── Section 2: Multi-language bulk activation ── */}
            <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-[#E5E7EB] font-semibold flex items-center gap-2 mb-1">
                  <Languages size={16} className="text-blue-400" /> Enable Multi-Language on All Scenarios
                </h3>
                <p className="text-[#9CA3AF] text-xs">
                  Sets <code className="text-blue-300">languages_enabled</code> to{' '}
                  <code className="text-blue-300">[python, javascript, java, cpp]</code> on every existing scenario
                  so users can solve them in any supported language.
                </p>
              </div>
              <button
                onClick={handleSetAllLanguages}
                disabled={settingLanguages}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0D4475] hover:bg-[#1a5a99] text-white font-semibold transition-colors disabled:opacity-50 text-sm border border-blue-600/30"
              >
                {settingLanguages ? <VortLoader size="sm" /> : <Languages size={16} />}
                {settingLanguages ? 'Applying…' : 'Enable All 4 Languages on All Scenarios'}
              </button>
            </div>

            {/* ── Section 3: Manual JSON import ── */}
            <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-[#E5E7EB] font-semibold flex items-center gap-2 mb-1">
                  <Upload size={16} className="text-blue-400" /> Manual JSON Paste
                </h3>
                <p className="text-[#9CA3AF] text-xs">
                  Paste a JSON array of problems (or an object with a <code className="text-blue-300">&quot;problems&quot;</code> key).
                  Accepts both the native schema and content-file schema (<code className="text-blue-300">starter_code</code>, <code className="text-blue-300">hints[]</code>, <code className="text-blue-300">easy/medium/hard</code>).
                </p>
              </div>
              <textarea
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder={`[\n  {\n    "title": "Fix the loop",\n    "description": "...",\n    "mode": "practice",\n    "difficulty": "beginner",\n    "buggy_code": "...",\n    "expected_output": "...",\n    "bug_type": "logic"\n  }\n]`}
                rows={12}
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-2.5 text-sm text-[#E5E7EB] font-mono focus:outline-none focus:border-blue-500/50 resize-none"
              />
              <button
                onClick={handleImport}
                disabled={importing || !importJson.trim()}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0D4475] hover:bg-[#1a5a99] text-white font-semibold transition-colors disabled:opacity-50 text-sm border border-blue-600/30"
              >
                {importing ? <VortLoader size="sm" /> : <Upload size={16} />}
                {importing ? 'Importing...' : 'Import from JSON'}
              </button>
              {importResult && (
                <div className={`p-4 rounded-xl border text-sm space-y-2 ${
                  importResult.errors.length === 0
                    ? 'bg-green-500/10 border-green-500/30 text-green-300'
                    : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300'
                }`}>
                  <p className="font-semibold">✓ Imported {importResult.imported} problem(s){importResult.errors.length > 0 && ` · ${importResult.errors.length} error(s)`}</p>
                  {importResult.errors.map((err, i) => <p key={i} className="text-xs text-red-400 font-mono">{err}</p>)}
                </div>
              )}
              <details className="text-sm text-[#9CA3AF]/70">
                <summary className="cursor-pointer hover:text-[#E5E7EB]">Field reference (native schema)</summary>
                <pre className="mt-2 p-3 bg-[#0A0F1C]/60 rounded-lg text-xs font-mono text-[#9CA3AF] overflow-x-auto">{`{
  "title":           string  (required)
  "description":     string  (required)
  "mode":            "learning" | "practice" | "challenge"
  "difficulty":      "beginner" | "intermediate" | "advanced"
  "buggy_code":      string  — or "starter_code" (content format)
  "expected_output": string  (required)
  "bug_type":        string  — or "category" (content format)
  "hint":            string  — or "hints": [] (content format)
  "explanation":     string  (optional)
  "order_index":     number  (optional)
  "language":        "python" | "javascript" | "java" | "cpp"
  "test_cases":      JSON string (optional)
}`}</pre>
              </details>
            </div>
          </div>
        )}
        {/* ── FEEDBACK TAB ─────────────────────────────────────────────────── */}
        {activeTab === 'feedback' && (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <p className="text-[#9CA3AF] text-sm">{feedbackItems.length} items</p>
                <select
                  value={feedbackStatusFilter}
                  onChange={(e) => setFeedbackStatusFilter(e.target.value)}
                  className="text-xs bg-[#111827] border border-[#1d3a6e]/40 rounded-lg px-2 py-1 text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
                >
                  <option value="">All statuses</option>
                  <option value="open">Open</option>
                  <option value="in_review">In Review</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <button onClick={loadFeedback} className="flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#E5E7EB] hover:bg-[#0D4475]/20 font-medium py-2 px-4 rounded-xl transition-all duration-200">
                <RefreshCw size={13} /> Refresh
              </button>
            </div>

            {loadingFeedback ? (
              <div className="flex justify-center py-20"><VortLoader size="md" /></div>
            ) : (
              <div className="space-y-3">
                {feedbackItems.length === 0 ? (
                  <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl text-center py-12 text-[#9CA3AF]/70">No feedback yet.</div>
                ) : (
                  feedbackItems.map((fb) => (
                    <FeedbackCard
                      key={fb.id}
                      item={fb}
                      loading={updatingFeedback === fb.id}
                      onUpdate={handleFeedbackUpdate}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

// ── Feedback card component ────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  bug_report: 'bg-red-500/20 text-red-400 border-red-500/30',
  feature_request: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  content_issue: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  general: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  praise: 'bg-green-500/20 text-green-400 border-green-500/30',
};

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  in_review: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  resolved: 'bg-green-500/20 text-green-400 border-green-500/30',
  closed: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

function FeedbackCard({
  item,
  loading,
  onUpdate,
}: {
  item: FeedbackItem;
  loading: boolean;
  onUpdate: (id: number, status: string, note?: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [adminNote, setAdminNote] = useState(item.admin_note ?? '');
  const [selectedStatus, setSelectedStatus] = useState(item.status);

  return (
    <div className="bg-[#111827] border border-[#1d3a6e]/40 rounded-2xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-[10px] font-bold border rounded-full px-2 py-0.5 ${CATEGORY_COLORS[item.category] ?? ''}`}>
              {item.category.replace('_', ' ')}
            </span>
            <span className={`text-[10px] font-bold border rounded-full px-2 py-0.5 ${STATUS_COLORS[item.status] ?? ''}`}>
              {item.status.replace('_', ' ')}
            </span>
            <span className="text-xs text-[#9CA3AF]/70">{new Date(item.created_at).toLocaleDateString()}</span>
          </div>
          <p className="text-[#E5E7EB] font-semibold text-sm">{item.subject}</p>
        </div>
        <button onClick={() => setExpanded((v) => !v)} className="text-[#9CA3AF]/70 hover:text-[#E5E7EB] text-xs flex-shrink-0">
          {expanded ? 'Collapse ▲' : 'Expand ▼'}
        </button>
      </div>

      {expanded && (
        <div className="space-y-3 pt-1">
          <p className="text-[#9CA3AF] text-sm leading-relaxed bg-[#0A0F1C]/50 rounded-lg p-3">{item.body}</p>

          {item.admin_note && (
            <div className="bg-[#0D4475]/10 border border-[#0D4475]/30 rounded-lg p-3 text-xs text-blue-300">
              <span className="font-bold">Admin Note: </span>{item.admin_note}
            </div>
          )}

          <div className="flex items-end gap-2 flex-wrap">
            <div className="flex-1 min-w-0">
              <label className="text-xs text-[#9CA3AF]/70 mb-1 block">Admin Note</label>
              <input
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Leave a note…"
                className="w-full bg-[#0A0F1C]/60 border border-[#1d3a6e]/40 rounded-lg px-3 py-1.5 text-xs text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
              />
            </div>
            <div>
              <label className="text-xs text-[#9CA3AF]/70 mb-1 block">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as FeedbackItem['status'])}
                className="bg-[#111827] border border-[#1d3a6e]/40 rounded-lg px-2 py-1.5 text-xs text-[#E5E7EB] focus:outline-none focus:border-blue-500/50"
              >
                <option value="open">Open</option>
                <option value="in_review">In Review</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <button
              onClick={() => onUpdate(item.id, selectedStatus, adminNote || undefined)}
              disabled={loading}
              className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5 disabled:opacity-50"
            >
              {loading ? <VortLoader size="sm" /> : <CheckCircle2 size={12} />}
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

