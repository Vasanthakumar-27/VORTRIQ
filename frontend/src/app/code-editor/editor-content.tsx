'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Editor from '@monaco-editor/react';
import { scenarioApi } from '@/lib/api';
import apiClient from '@/lib/api';
import { ScenarioDetail, ScenarioSubmitResponse } from '@/types';
import GooeyNav from '@/components/GooeyNav';
import TimerBar from '@/components/TimerBar';
import ScoreDisplay from '@/components/ScoreDisplay';
import MotivationalQuote from '@/components/MotivationalQuote';
import {
  Play,
  Copy,
  Trash2,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  Zap,
  Lightbulb,
  ArrowRight,
  RefreshCw,
  Code2,
  CheckSquare,
  XSquare,
} from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';
import { TestCaseResult } from '@/types';
import { IconScenario, IconBugType, IconHint, IconExpectedOutput, IconExplanation } from '@/components/VortIcons';

interface ExecutionResult {
  output: string;
  error: string;
  execution_time: number;
  status: 'success' | 'error' | 'timeout' | 'sandbox_error';
}

const SAMPLE_CODE: Record<string, string> = {
  python: `# Welcome to VORTRIQ Code Editor!
print("Hello, VORTRIQ!")
print("This is a secure Python sandbox.")

result = 42 + 8
print(f"Answer: {result}")

numbers = [1, 2, 3, 4, 5]
print(f"Sum: {sum(numbers)}")`,

  javascript: `// Welcome to VORTRIQ Code Editor!
console.log("Hello, VORTRIQ!");
console.log("This is a secure Node.js sandbox.");

const result = 42 + 8;
console.log("Answer:", result);

const numbers = [1, 2, 3, 4, 5];
console.log("Sum:", numbers.reduce((a, b) => a + b, 0));`,

  java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, VORTRIQ!");
        int result = 42 + 8;
        System.out.println("Answer: " + result);
    }
}`,

  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, VORTRIQ!" << endl;
    int result = 42 + 8;
    cout << "Answer: " << result << endl;
    return 0;
}`,
};

const DIFFICULTY_BADGE: Record<string, string> = {
  beginner: 'bg-green-500/20 text-green-400 border-green-500/30',
  intermediate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  advanced: 'bg-red-500/20 text-red-400 border-red-500/30',
};

type Language = 'python' | 'javascript' | 'java' | 'cpp';

export function CodeEditorContent() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const scenarioId = searchParams.get('scenario') ? Number(searchParams.get('scenario')) : null;
  const modeParam = searchParams.get('mode') ?? null;

  const [scenario, setScenario] = useState<ScenarioDetail | null>(null);
  const [scenarioLoading, setScenarioLoading] = useState(false);
  const [submitResult, setSubmitResult] = useState<ScenarioSubmitResponse | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [hintsUsedCount, setHintsUsedCount] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [modeScenarioIds, setModeScenarioIds] = useState<number[]>([]);
  const startTimeRef = useRef<number | null>(null);

  const [code, setCode] = useState(SAMPLE_CODE.python);
  const [language, setLanguage] = useState<Language>('python');
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [editorTheme, setEditorTheme] = useState('vs-dark');

  useEffect(() => {
    setEditorTheme(localStorage.getItem('editor_theme') || 'vs-dark');
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated || !modeParam) return;
    scenarioApi.list(modeParam).then((res) => {
      setModeScenarioIds(res.scenarios.map((s) => s.id));
    }).catch(() => {});
  }, [isAuthenticated, modeParam]);

  useEffect(() => {
    if (!scenarioId) return;
    setScenarioLoading(true);
    setSubmitResult(null);
    setResult(null);
    setShowHint(false);
    setHintsUsedCount(0);
    setTimerActive(false);
    startTimeRef.current = null;
    scenarioApi
      .get(scenarioId)
      .then((s) => {
        setScenario(s);
        // Default to Python for all scenarios
        setCode(SAMPLE_CODE.python);
        setLanguage('python');
      })
      .catch(() => setScenario(null))
      .finally(() => setScenarioLoading(false));
  }, [scenarioId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <VortLoader size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const handleExecute = async () => {
    if (!code.trim()) {
      setResult({ output: '', error: 'Code is empty!', execution_time: 0, status: 'error' });
      return;
    }
    setExecuting(true);
    try {
      const res = await apiClient.post(`/api/v1/code/execute`, {
        code,
        language,
        scenario_id: scenarioId,
      });
      setResult(res.data);
    } catch (err: any) {
      setResult({
        output: '',
        error: err.response?.data?.detail || 'Execution failed',
        execution_time: 0,
        status: 'sandbox_error',
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async () => {
    if (!scenarioId) return;
    setScenarioLoading(true);
    try {
      const response = await scenarioApi.submit(scenarioId, code, hintsUsedCount, undefined, language);
      setSubmitResult(response);
      setTimerActive(false);
    } catch (err: any) {
      setSubmitResult({
        passed: false,
        actual_output: '',
        expected_output: '',
        execution_time: 0,
        attempts_count: 0,
        hints_used: 0,
      });
    } finally {
      setScenarioLoading(false);
    }
  };

  const handleNavigate = (direction: 'prev' | 'next') => {
    if (!scenarioId) return;
    const currentIndex = modeScenarioIds.indexOf(scenarioId);
    if (currentIndex === -1) return;
    const newIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (newIndex >= 0 && newIndex < modeScenarioIds.length) {
      router.push(`/code-editor?scenario=${modeScenarioIds[newIndex]}&mode=${modeParam}`);
    }
  };

  if (scenarioLoading && !scenario) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <VortLoader size="lg" />
      </div>
    );
  }

  if (!scenario) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center text-center">
        <div className="p-8 rounded-xl border border-dark-700/30 bg-dark-800/50 max-w-md">
          <h1 className="text-xl font-bold text-beige-100 mb-2">No Scenario Found</h1>
          <p className="text-gray-400 mb-6">Select a scenario from {modeParam} to get started.</p>
          <Link
            href={`/${modeParam}`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition"
          >
            Back to {modeParam} <ChevronRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950 bg-grid overflow-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-accent w-96 h-96 -top-48 -right-48 opacity-10 animate-pulse-glow" />
        <div className="orb-primary w-64 h-64 top-1/2 left-0 opacity-10 animate-pulse-glow animation-delay-300" />
      </div>

      <div className="relative z-40">
        <nav className="glass border-b border-dark-700/30 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <Link href={`/${modeParam}`} className="flex items-center gap-2 text-beige-100 hover:text-white transition">
              <ChevronRight size={20} className="rotate-180" />
              Back
            </Link>
            <h1 className="text-xl font-bold text-beige-100 truncate max-w-2xl">{scenario.title}</h1>
            <div className="flex items-center gap-2">
              {scenario.time_limit && <TimerBar seconds={scenario.time_limit * 60} active={timerActive} onExpire={() => setTimerActive(false)} />}
            </div>
          </div>
        </nav>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="card">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-lg font-bold text-beige-100">Challenge</h2>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${DIFFICULTY_BADGE[scenario.difficulty] || ''}`}>
                  {scenario.difficulty}
                </span>
              </div>
              <div className="text-sm text-gray-300 space-y-2">
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <IconScenario size={16} />
                    <span className="text-xs font-semibold tracking-widest text-slate-400">SCENARIO</span>
                  </div>
                  <p>{scenario.description}</p>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="text-sm font-bold text-beige-100 mb-3">CHALLENGE INFO</h3>
              <div className="text-xs text-gray-300 space-y-2">
                <div className="flex items-center gap-2">
                  <IconBugType size={16} />
                  <span className="font-mono" style={{ color: '#fb923c' }}>{scenario.bug_type}</span>
                </div>
                {scenario.time_limit && (
                  <p><strong>Time Limit:</strong> {scenario.time_limit} minutes</p>
                )}
              </div>
            </div>

            {scenario.hint && (
              <div className="card">
                <button
                  onClick={() => setShowHint(!showHint)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 transition text-sm font-semibold mb-3"
                >
                  <IconHint size={16} />
                  {showHint ? 'Hide' : 'Show'} Hint ({hintsUsedCount} used)
                </button>
                {showHint && (
                  <div className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20 text-sm text-yellow-100">
                    {scenario.hint}
                  </div>
                )}
              </div>
            )}
            {submitResult?.passed && scenario.explanation && (
              <div className="card" style={{ borderColor: 'rgba(59,130,246,0.25)', background: 'rgba(59,130,246,0.06)' }}>
                <div className="flex items-center gap-2 mb-3">
                  <IconExplanation size={18} />
                  <h3 className="text-sm font-bold" style={{ color: '#93c5fd' }}>Explanation</h3>
                </div>
                <p className="text-sm" style={{ color: 'rgba(229,231,235,0.8)' }}>{scenario.explanation}</p>
              </div>
            )}

            {submitResult?.passed && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(45,212,191,0.2)' }}>
                <IconExpectedOutput size={16} />
                <span className="text-xs font-semibold" style={{ color: '#2dd4bf' }}>Output Verified ✓</span>
              </div>
            )}          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="card p-0 overflow-hidden">
              <div className="bg-dark-800 border-b border-dark-700/30 px-4 py-3 flex items-center justify-between">
                <select
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value as Language);
                    setCode(SAMPLE_CODE[e.target.value as Language] || '');
                  }}
                  className="px-3 py-1 bg-dark-700 border border-dark-600 rounded text-gray-300 text-sm font-mono"
                >
                  {(['python', 'javascript', 'java', 'cpp'] as const).map((lang) => (
                    <option key={lang} value={lang}>
                      {lang.toUpperCase()}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleCopyCode}
                  className="flex items-center gap-1 px-2 py-1 text-gray-400 hover:text-gray-300 text-xs transition"
                >
                  <Copy size={14} />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <div className="h-96">
                <Editor
                  height="100%"
                  language={language === 'javascript' ? 'javascript' : language}
                  value={code}
                  onChange={(v) => setCode(v || '')}
                  theme={editorTheme}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    fontFamily: 'Fira Code, Consolas, monospace',
                  }}
                />
              </div>
            </div>

            <div className="card">
              <div className="flex gap-2 mb-4">
                <button
                  onClick={handleExecute}
                  disabled={executing}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition disabled:opacity-50"
                >
                  {executing ? <VortLoader size="sm" /> : <Play size={16} />}
                  {executing ? 'Executing...' : 'Run'}
                </button>
                <button
                  onClick={handleSubmit}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50"
                  disabled={scenarioLoading}
                >
                  <CheckSquare size={16} />
                  {scenarioLoading ? 'Submitting...' : 'Submit'}
                </button>
              </div>

              {result && (
                <div className={`p-4 rounded-lg border ${result.status === 'success' ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                  <p className={`text-sm font-semibold mb-2 ${result.status === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                    {result.status === 'success' ? 'Execution Successful' : 'Execution Failed'}
                  </p>
                  {result.output && (
                    <div className="text-xs text-gray-300 font-mono bg-dark-950 p-2 rounded mb-2 overflow-auto max-h-32 whitespace-pre">
                      {result.output}
                    </div>
                  )}
                  {result.error && (
                    <div className="text-xs text-red-400 font-mono bg-dark-950 p-2 rounded overflow-auto max-h-32 whitespace-pre">
                      {result.error}
                    </div>
                  )}
                </div>
              )}

              {submitResult && (
                <div className={`p-4 rounded-lg border mt-4 ${submitResult.passed ? 'bg-green-500/10 border-green-500/30' : 'bg-orange-500/10 border-orange-500/30'}`}>
                  <p className={`text-sm font-semibold mb-2 ${submitResult.passed ? 'text-green-400' : 'text-orange-400'}`}>
                    {submitResult.passed ? '🎉 All Tests Passed!' : 'Some Tests Failed'}
                  </p>
                  {submitResult.test_case_results && submitResult.test_case_results.length > 0 && (
                    <div className="text-xs text-gray-300 space-y-1">
                      <p className="text-gray-400">Test Results: {submitResult.test_case_results.filter(t => t.passed).length}/{submitResult.test_case_results.length} passed</p>
                    </div>
                  )}
                  {submitResult.score !== null && submitResult.score !== undefined && (
                    <p className="text-xs text-orange-400 mt-2">Score: +{submitResult.score}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <MotivationalQuote />
    </div>
  );
}
