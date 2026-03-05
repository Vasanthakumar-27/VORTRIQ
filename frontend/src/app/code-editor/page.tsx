'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Editor from '@monaco-editor/react';
import { scenarioApi } from '@/lib/api';
import apiClient from '@/lib/api';
import { ScenarioDetail, ScenarioSubmitResponse } from '@/types';
import GooeyNav from '@/components/GooeyNav';
import {
  Play,
  Loader2,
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
} from 'lucide-react';

interface ExecutionResult {
  output: string;
  error: string;
  execution_time: number;
  status: 'success' | 'error' | 'timeout' | 'sandbox_error';
}

const SAMPLE_CODE = `# Welcome to VORTRIQ Code Editor!
# Write Python code below and click "Run Code" to execute it.

print("Hello, VORTRIQ!")
print("This is a secure Python sandbox.")

# Try some math:
result = 42 + 8
print(f"Answer: {result}")

# Or work with lists:
numbers = [1, 2, 3, 4, 5]
print(f"Sum: {sum(numbers)}")`;

const DIFFICULTY_BADGE: Record<string, string> = {
  beginner: 'bg-green-500/20 text-green-400 border-green-500/30',
  intermediate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  advanced: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export default function CodeEditorPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const scenarioId = searchParams.get('scenario') ? Number(searchParams.get('scenario')) : null;

  const [scenario, setScenario] = useState<ScenarioDetail | null>(null);
  const [scenarioLoading, setScenarioLoading] = useState(false);
  const [submitResult, setSubmitResult] = useState<ScenarioSubmitResponse | null>(null);
  const [showHint, setShowHint] = useState(false);

  const [code, setCode] = useState(SAMPLE_CODE);
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!scenarioId) return;
    setScenarioLoading(true);
    setSubmitResult(null);
    setResult(null);
    setShowHint(false);
    scenarioApi
      .get(scenarioId)
      .then((s) => {
        setScenario(s);
        setCode(s.buggy_code);
      })
      .catch(() => setScenario(null))
      .finally(() => setScenarioLoading(false));
  }, [scenarioId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin text-primary-500" size={48} />
          <p className="text-beige-400 animate-pulse">Loading editor...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) return null;

  const handleSandboxExecute = async () => {
    if (!code.trim()) {
      setResult({ output: '', error: 'Please enter some code to execute', execution_time: 0, status: 'error' });
      return;
    }
    setExecuting(true);
    setResult(null);
    try {
      const res = await apiClient.post<ExecutionResult>('/api/v1/code/execute', {
        code,
        language: 'python',
      });
      setResult(res.data);
    } catch (err: any) {
      setResult({
        output: '',
        error: err.response?.data?.detail || 'Failed to execute code',
        execution_time: 0,
        status: 'sandbox_error',
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleSubmitScenario = async () => {
    if (!scenario || !code.trim()) return;
    setExecuting(true);
    setSubmitResult(null);
    setResult(null);
    try {
      const res = await scenarioApi.submit(scenario.id, code);
      setSubmitResult(res);
    } catch (err: any) {
      setResult({
        output: '',
        error: err.response?.data?.detail || 'Submission failed',
        execution_time: 0,
        status: 'sandbox_error',
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleReset = () => {
    if (scenario) {
      setCode(scenario.buggy_code);
    } else {
      setCode(SAMPLE_CODE);
    }
    setResult(null);
    setSubmitResult(null);
  };

  const handleCopyOutput = () => {
    const text = result?.output || submitResult?.actual_output || '';
    if (text) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleNextScenario = () => {
    if (!scenario) return;
    router.push(`/code-editor?mode=${scenario.mode}&scenario=${scenario.id + 1}`);
  };

  const handlePrevScenario = () => {
    if (!scenario) return;
    router.push(`/code-editor?mode=${scenario.mode}&scenario=${scenario.id - 1}`);
  };

  const isScenarioMode = !!scenarioId && !!scenario;
  const runAction = isScenarioMode ? handleSubmitScenario : handleSandboxExecute;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-green-400';
      case 'error': return 'text-red-400';
      case 'timeout': return 'text-yellow-400';
      default: return 'text-beige-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle2 size={20} />;
      case 'timeout': return <Clock size={20} />;
      default: return <AlertCircle size={20} />;
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 bg-grid overflow-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-primary w-96 h-96 -top-48 -left-48 opacity-20 animate-pulse-glow" />
        <div className="orb-secondary w-80 h-80 bottom-0 right-1/4 opacity-20 animate-pulse-glow animation-delay-300" />
      </div>

      <nav className="glass border-b border-dark-700/30 sticky top-0 z-50 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl" />
                <span className="text-xl font-bold gradient-text">VORTRIQ</span>
              </Link>
              {isScenarioMode && (
                <span className="text-dark-500 text-sm hidden sm:block">
                  / {scenario.mode} / #{scenario.order_index}
                </span>
              )}
            </div>
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="nav-link flex items-center gap-1">
                <span>Dashboard</span>
                <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {scenarioId && scenarioLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-primary-500" size={40} />
          </div>
        )}

        {isScenarioMode && !scenarioLoading && (
          <div className="mb-6 card-glow animate-fade-in">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border capitalize ${DIFFICULTY_BADGE[scenario.difficulty] ?? ''}`}>
                    {scenario.difficulty}
                  </span>
                  <span className="text-xs font-mono text-primary-400 bg-primary-500/10 px-2 py-0.5 rounded-full border border-primary-500/20 capitalize">
                    {scenario.mode}
                  </span>
                  <span className="text-xs text-dark-400 font-mono">{scenario.bug_type}</span>
                </div>
                <h1 className="text-2xl font-bold text-beige-100 mb-1">{scenario.title}</h1>
                <p className="text-beige-400 text-sm leading-relaxed">{scenario.description}</p>
              </div>

              {scenario.hint && (
                <button
                  onClick={() => setShowHint((v) => !v)}
                  className="btn-outline flex items-center gap-2 shrink-0"
                >
                  <Lightbulb size={16} className={showHint ? 'text-yellow-400' : ''} />
                  {showHint ? 'Hide Hint' : 'Show Hint'}
                </button>
              )}
            </div>

            {/* Back / Next scenario navigation */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-dark-700/50">
              <GooeyNav
                items={[
                  { label: '← Back',  onClick: handlePrevScenario },
                  { label: 'Next →', onClick: handleNextScenario },
                ]}
                blobClassName="bg-primary-400/40"
                className="gap-0"
              />
              <span className="text-xs text-dark-400 font-mono">
                Scenario #{scenario.order_index}
              </span>
            </div>

            {showHint && scenario.hint && (
              <div className="mt-4 flex items-start gap-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-4 py-3">
                <Lightbulb size={16} className="text-yellow-400 mt-0.5 shrink-0" />
                <p className="text-yellow-200 text-sm">{scenario.hint}</p>
              </div>
            )}
          </div>
        )}

        {!scenarioId && (
          <div className="mb-8 animate-fade-in">
            <h1 className="text-4xl font-bold text-beige-100 mb-2">Code Editor</h1>
            <p className="text-beige-400">Execute Python code in a secure sandbox environment</p>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6 animate-fade-in animation-delay-100">
          <div className="card-glow">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-beige-100 flex items-center gap-2">
                <Code2 className="text-primary-400" size={20} />
                Python Code
              </h2>
              <button
                onClick={handleReset}
                className="text-xs text-beige-400 hover:text-beige-200 transition-colors flex items-center gap-1"
              >
                <RefreshCw size={12} />
                {isScenarioMode ? 'Reset to buggy' : 'Load sample'}
              </button>
            </div>

            <div className="border border-dark-700 rounded-xl overflow-hidden">
              <Editor
                height="400px"
                defaultLanguage="python"
                value={code}
                onChange={(v) => setCode(v || '')}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  fontFamily: 'Fira Code, monospace',
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4,
                  wordWrap: 'on',
                  padding: { top: 16, bottom: 16 },
                }}
              />
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={runAction}
                disabled={executing}
                className="btn-primary flex items-center gap-2 flex-1 justify-center"
              >
                {executing ? (
                  <><Loader2 className="animate-spin" size={18} />Executing...</>
                ) : (
                  <><Play size={18} />{isScenarioMode ? 'Submit Solution' : 'Run Code'}</>
                )}
              </button>
              <button
                onClick={() => { setCode(''); setResult(null); setSubmitResult(null); }}
                className="btn-outline flex items-center gap-2"
              >
                <Trash2 size={18} />
                Clear
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {submitResult && (
              <div className={`card-glow border-2 ${submitResult.passed ? 'border-green-500/40 bg-green-500/5' : 'border-red-500/40 bg-red-500/5'}`}>
                <div className="flex items-center gap-3 mb-4">
                  {submitResult.passed ? (
                    <CheckCircle2 size={28} className="text-green-400 shrink-0" />
                  ) : (
                    <AlertCircle size={28} className="text-red-400 shrink-0" />
                  )}
                  <div>
                    <p className={`text-xl font-bold ${submitResult.passed ? 'text-green-400' : 'text-red-400'}`}>
                      {submitResult.passed ? 'Correct!' : 'Not quite yet'}
                    </p>
                    <p className="text-beige-400 text-xs">
                      Attempt #{submitResult.attempts_count} &middot; {(submitResult.execution_time * 1000).toFixed(0)}ms
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 mb-4">
                  <div>
                    <p className="text-xs text-beige-400 mb-1">YOUR OUTPUT</p>
                    <div className={`bg-dark-900 border rounded-lg p-3 font-mono text-sm whitespace-pre-wrap break-words max-h-32 overflow-y-auto ${submitResult.passed ? 'border-green-500/20 text-green-300' : 'border-red-500/20 text-red-300'}`}>
                      {submitResult.actual_output || '(empty)'}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-beige-400 mb-1">EXPECTED OUTPUT</p>
                    <div className="bg-dark-900 border border-dark-700 rounded-lg p-3 font-mono text-sm text-beige-300 whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                      {submitResult.expected_output || '(empty)'}
                    </div>
                  </div>
                </div>

                {submitResult.passed && submitResult.explanation && (
                  <div className="bg-primary-500/10 border border-primary-500/20 rounded-xl px-4 py-3 mb-4">
                    <p className="text-xs text-beige-400 mb-1 font-semibold uppercase tracking-wider">Explanation</p>
                    <p className="text-beige-200 text-sm">{submitResult.explanation}</p>
                  </div>
                )}

                {submitResult.passed && (
                  <button
                    onClick={handleNextScenario}
                    className="btn-primary flex items-center gap-2 w-full justify-center"
                  >
                    Next Scenario
                    <ArrowRight size={18} />
                  </button>
                )}
              </div>
            )}

            {result && (
              <div className="card-glow">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-beige-100">Output</h2>
                  <div className={`flex items-center gap-2 ${getStatusColor(result.status)}`}>
                    {getStatusIcon(result.status)}
                    <span className="text-sm font-medium capitalize">
                      {result.status === 'success' ? 'Success' : result.status}
                    </span>
                  </div>
                </div>

                {result.output && (
                  <div className="mb-4">
                    <p className="text-xs text-beige-400 mb-2">STDOUT</p>
                    <div className="bg-dark-900 border border-dark-700 rounded-lg p-4 font-mono text-sm text-green-400 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                      {result.output}
                    </div>
                  </div>
                )}

                {result.error && (
                  <div className="mb-4">
                    <p className="text-xs text-beige-400 mb-2">STDERR / ERROR</p>
                    <div className="bg-dark-900 border border-red-500/30 rounded-lg p-4 font-mono text-sm text-red-400 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                      {result.error}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between bg-dark-800/50 border border-dark-700 rounded-lg p-3">
                  <span className="text-beige-400 text-sm">Execution Time</span>
                  <span className="text-beige-100 font-mono font-semibold">
                    {(result.execution_time * 1000).toFixed(0)}ms
                  </span>
                </div>

                {result.output && (
                  <button
                    onClick={handleCopyOutput}
                    className="w-full btn-ghost flex items-center justify-center gap-2 mt-3"
                  >
                    <Copy size={16} />
                    {copied ? 'Copied!' : 'Copy Output'}
                  </button>
                )}
              </div>
            )}

            {!result && !submitResult && (
              <div className="card-glow">
                <h2 className="text-lg font-bold text-beige-100 mb-4">Output</h2>
                <div className="bg-dark-800/50 border border-dark-700 rounded-lg p-8 text-center">
                  <div className="w-12 h-12 rounded-xl bg-dark-700/50 flex items-center justify-center mx-auto mb-3">
                    <Zap className="text-dark-600" size={24} />
                  </div>
                  <p className="text-beige-400 text-sm">
                    {isScenarioMode ? 'Fix the bug then click Submit Solution' : 'Run code to see output here'}
                  </p>
                </div>
              </div>
            )}

            {!isScenarioMode && (
              <div className="card text-sm space-y-2">
                <p className="font-semibold text-beige-100">Security Features:</p>
                <ul className="space-y-1 text-beige-400">
                  <li>• 5-second execution timeout</li>
                  <li>• 128MB memory limit</li>
                  <li>• No filesystem access</li>
                  <li>• No external network</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
