'use client';

/**
 * Code Editor Page - Python code execution playground
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Editor from '@monaco-editor/react';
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
} from 'lucide-react';
import apiClient from '@/lib/api';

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

export default function CodeEditorPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [code, setCode] = useState(SAMPLE_CODE);
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin text-primary-500" size={48} />
          <p className="text-dark-400 animate-pulse">Loading editor...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const handleExecute = async () => {
    if (!code.trim()) {
      setResult({
        output: '',
        error: 'Please enter some code to execute',
        execution_time: 0,
        status: 'error',
      });
      return;
    }

    setExecuting(true);
    setResult(null);

    try {
      const response = await apiClient.post<ExecutionResult>('/api/v1/code/execute', {
        code,
        language: 'python',
      });

      setResult(response.data);
    } catch (error: any) {
      setResult({
        output: '',
        error: error.response?.data?.detail || 'Failed to execute code',
        execution_time: 0,
        status: 'sandbox_error',
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleClear = () => {
    setCode('');
    setResult(null);
  };

  const handleLoadSample = () => {
    setCode(SAMPLE_CODE);
  };

  const handleCopyOutput = () => {
    if (result?.output) {
      navigator.clipboard.writeText(result.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      case 'timeout':
        return 'text-yellow-400';
      default:
        return 'text-dark-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 size={20} />;
      case 'timeout':
        return <Clock size={20} />;
      default:
        return <AlertCircle size={20} />;
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 bg-grid overflow-hidden">
      {/* Ambient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-primary w-96 h-96 -top-48 -left-48 opacity-20 animate-pulse-glow" />
        <div className="orb-secondary w-80 h-80 bottom-0 right-1/4 opacity-20 animate-pulse-glow animation-delay-300" />
      </div>

      {/* Navigation */}
      <nav className="glass border-b border-dark-700/30 sticky top-0 z-50 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl" />
                <span className="text-xl font-bold gradient-text">VORTRIQ</span>
              </Link>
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

      {/* Main Content */}
      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-4xl font-bold text-dark-100 mb-2">
            Code Editor
          </h1>
          <p className="text-dark-400">
            Execute Python code in a secure sandbox environment
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 animate-fade-in animation-delay-100">
          {/* Code Editor Section */}
          <div className="card-glow">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-dark-100 flex items-center gap-2">
                <Zap className="text-primary-400" size={20} />
                Python Code
              </h2>
              <button
                onClick={handleLoadSample}
                className="text-xs text-dark-400 hover:text-dark-200 transition-colors"
              >
                Load sample
              </button>
            </div>

            <div className="border border-dark-700 rounded-xl overflow-hidden">
              <Editor
                height="400px"
                defaultLanguage="python"
                value={code}
                onChange={(value) => setCode(value || '')}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  fontFamily: 'Fira Code, monospace',
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: 'on',
                  padding: { top: 16, bottom: 16 },
                }}
              />
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={handleExecute}
                disabled={executing}
                className="btn-primary flex items-center gap-2 flex-1 justify-center"
              >
                {executing ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Executing...
                  </>
                ) : (
                  <>
                    <Play size={18} />
                    Run Code
                  </>
                )}
              </button>
              <button
                onClick={handleClear}
                className="btn-outline flex items-center gap-2"
              >
                <Trash2 size={18} />
                Clear
              </button>
            </div>
          </div>

          {/* Console Output Section */}
          <div className="space-y-4">
            <div className="card-glow">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-dark-100">Output</h2>
                {result && (
                  <div className={`flex items-center gap-2 ${getStatusColor(result.status)}`}>
                    {getStatusIcon(result.status)}
                    <span className="text-sm font-medium capitalize">
                      {result.status === 'success' ? 'Success' : result.status}
                    </span>
                  </div>
                )}
              </div>

              {result ? (
                <>
                  {/* Standard Output */}
                  {result.output && (
                    <div className="mb-4">
                      <p className="text-xs text-dark-400 mb-2">STDOUT</p>
                      <div className="bg-dark-900 border border-dark-700 rounded-lg p-4 font-mono text-sm text-green-400 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                        {result.output}
                      </div>
                    </div>
                  )}

                  {/* Standard Error */}
                  {result.error && (
                    <div className="mb-4">
                      <p className="text-xs text-dark-400 mb-2">STDERR / ERROR</p>
                      <div className="bg-dark-900 border border-red-500/30 rounded-lg p-4 font-mono text-sm text-red-400 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                        {result.error}
                      </div>
                    </div>
                  )}

                  {/* Execution Time */}
                  <div className="flex items-center justify-between bg-dark-800/50 border border-dark-700 rounded-lg p-3">
                    <span className="text-dark-400 text-sm">Execution Time</span>
                    <span className="text-dark-100 font-mono font-semibold">
                      {result.execution_time * 1000}ms
                    </span>
                  </div>

                  {/* Copy Button */}
                  {result.output && (
                    <button
                      onClick={handleCopyOutput}
                      className="w-full btn-ghost flex items-center justify-center gap-2 mt-3"
                    >
                      <Copy size={16} />
                      {copied ? 'Copied!' : 'Copy Output'}
                    </button>
                  )}
                </>
              ) : (
                <div className="bg-dark-800/50 border border-dark-700 rounded-lg p-8 text-center">
                  <div className="w-12 h-12 rounded-xl bg-dark-700/50 flex items-center justify-center mx-auto mb-3">
                    <Zap className="text-dark-600" size={24} />
                  </div>
                  <p className="text-dark-400 text-sm">
                    Run code to see output here
                  </p>
                </div>
              )}
            </div>

            {/* Info Card */}
            <div className="card text-sm text-dark-300 space-y-2">
              <p className="font-semibold text-dark-100">Security Features:</p>
              <ul className="space-y-1 text-dark-400">
                <li>• 5-second execution timeout</li>
                <li>• 128MB memory limit</li>
                <li>• No filesystem access</li>
                <li>• No external network</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
