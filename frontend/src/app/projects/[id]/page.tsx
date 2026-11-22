'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import { projectsApi } from '@/lib/api';
import { ProjectChallengeDetail, ProjectSubmitResponse } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const LANG_MAP: Record<string, string> = {
  python: 'python',
  javascript: 'javascript',
  java: 'java',
  cpp: 'cpp',
};

const LANG_ICONS: Record<string, string> = {
  python: '🐍',
  javascript: '⚡',
  java: '☕',
  cpp: '⚙️',
};

export default function ProjectIDEPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuth();
  const [challenge, setChallenge] = useState<ProjectChallengeDetail | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [activeFile, setActiveFile] = useState('');
  const [output, setOutput] = useState('');
  const [outputError, setOutputError] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ProjectSubmitResponse | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showDesc, setShowDesc] = useState(true);
  const [editorTheme, setEditorTheme] = useState('vs-dark');
  // Timer
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [timerExpired, setTimerExpired] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/login');
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    setEditorTheme(localStorage.getItem('editor_theme') || 'vs-dark');
  }, []);

  useEffect(() => {
    projectsApi.get(Number(id)).then((c) => {
      setChallenge(c);
      const parsed: Record<string, string> = JSON.parse(c.project_files || '{}');
      setFiles(parsed);
      setActiveFile(c.entry_file || Object.keys(parsed)[0] || '');
      if (c.time_limit) {
        setTimeLeft(c.time_limit);
        startTimeRef.current = Date.now();
        timerRef.current = setInterval(() => {
          const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
          const left = c.time_limit! - elapsed;
          if (left <= 0) {
            setTimeLeft(0);
            setTimerExpired(true);
            clearInterval(timerRef.current!);
          } else {
            setTimeLeft(left);
          }
        }, 500);
      }
    });
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [id]);

  const timeTaken = useCallback(() => {
    return (Date.now() - startTimeRef.current) / 1000;
  }, []);

  const handleRun = async () => {
    if (!challenge) return;
    setRunning(true);
    setOutput('');
    setOutputError('');
    try {
      const res = await projectsApi.run(challenge.id, { submitted_files: files });
      setOutput(res.actual_output || '');
      setOutputError(res.error_output || '');
    } catch {
      setOutputError('Execution failed. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!challenge) return;
    setSubmitting(true);
    try {
      const res = await projectsApi.submit(challenge.id, {
        submitted_files: files,
        time_taken: timeTaken(),
      });
      setResult(res);
      setShowModal(true);
    } catch {
      setOutputError('Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (!challenge) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <motion.div
          className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-3 bg-gray-900 border-b border-white/10 z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/projects')}
            className="text-gray-500 hover:text-white transition-colors text-sm"
          >
            ← Back
          </button>
          <span className="text-lg">{LANG_ICONS[challenge.language] ?? '💻'}</span>
          <h1 className="font-bold text-sm">{challenge.title}</h1>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 uppercase font-bold">
            {challenge.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Countdown timer */}
          {timeLeft !== null && (
            <motion.div
              animate={timeLeft < 30 ? { scale: [1, 1.05, 1] } : {}}
              transition={{ repeat: Infinity, duration: 0.6 }}
              className={`font-mono text-sm font-bold px-3 py-1 rounded-full border
                ${timerExpired
                  ? 'bg-red-600/20 text-red-400 border-red-500/40'
                  : timeLeft < 30
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-white/5 text-gray-300 border-white/10'
                }`}
            >
              {timerExpired ? '⏰ Time up!' : `⏱ ${formatTime(timeLeft)}`}
            </motion.div>
          )}

          <motion.button
            onClick={handleRun}
            disabled={running || submitting || timerExpired}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm font-semibold
              disabled:opacity-40 transition-colors"
          >
            {running ? '⏳ Running…' : '▶ Run'}
          </motion.button>

          <motion.button
            onClick={handleSubmit}
            disabled={running || submitting || timerExpired}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-semibold
              disabled:opacity-40 transition-colors shadow-lg shadow-violet-600/25"
          >
            {submitting ? '⏳ Submitting…' : '✓ Submit'}
          </motion.button>
        </div>
      </header>

      {/* Body: 3 panels */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left — Description */}
        <motion.div
          initial={{ width: showDesc ? 300 : 0 }}
          animate={{ width: showDesc ? 300 : 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="flex-shrink-0 bg-gray-900 border-r border-white/10 overflow-y-auto"
          style={{ minWidth: showDesc ? 240 : 0 }}
        >
          {showDesc && (
            <div className="p-4 text-sm space-y-5">
              <div>
                <h2 className="font-bold text-white mb-1">Challenge</h2>
                <p className="text-gray-400 text-xs leading-relaxed">{challenge.description}</p>
              </div>

              {challenge.hint && (
                <div>
                  <button
                    onClick={() => setShowHint((v) => !v)}
                    className="text-amber-400 text-xs font-semibold hover:text-amber-300 transition-colors"
                  >
                    {showHint ? '▼ Hide Hint' : '▶ Show Hint'}
                  </button>
                  <AnimatePresence>
                    {showHint && (
                      <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="text-amber-300/80 text-xs mt-2 leading-relaxed"
                      >
                        💡 {challenge.hint}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {challenge.bug_hints && (() => {
                const hints = JSON.parse(challenge.bug_hints);
                return hints.length > 0 ? (
                  <div>
                    <h3 className="font-semibold text-xs text-gray-300 mb-2">Bug Hints</h3>
                    <ul className="space-y-1.5">
                      {hints.map((h: string, i: number) => (
                        <li key={i} className="flex gap-2 text-xs text-gray-400">
                          <span className="text-violet-400 flex-shrink-0">•</span>
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null;
              })()}
            </div>
          )}
        </motion.div>

        {/* Middle — File explorer + Editor */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Tabs row / file explorer */}
          <div className="flex items-center bg-gray-900/80 border-b border-white/10 px-2 overflow-x-auto">
            {/* Toggle desc */}
            <button
              onClick={() => setShowDesc((v) => !v)}
              className="mr-2 text-gray-500 hover:text-white text-xs transition-colors flex-shrink-0"
              title="Toggle description"
            >
              {showDesc ? '◀' : '▶'}
            </button>

            {Object.keys(files).map((fn) => (
              <motion.button
                key={fn}
                onClick={() => setActiveFile(fn)}
                whileTap={{ scale: 0.96 }}
                className={`px-4 py-2.5 text-xs font-mono whitespace-nowrap transition-all border-b-2
                  ${activeFile === fn
                    ? 'text-white border-violet-400 bg-white/[0.04]'
                    : 'text-gray-500 border-transparent hover:text-gray-300 hover:bg-white/[0.02]'
                  }`}
              >
                {fn === challenge.entry_file ? '★ ' : ''}{fn}
              </motion.button>
            ))}
          </div>

          {/* Editor */}
          <div className="flex-1 overflow-hidden">
            <MonacoEditor
              height="100%"
              language={LANG_MAP[challenge.language] ?? 'plaintext'}
              theme={editorTheme}
              value={files[activeFile] ?? ''}
              onChange={(val) => {
                if (val !== undefined) {
                  setFiles((prev) => ({ ...prev, [activeFile]: val }));
                }
              }}
              options={{
                fontSize: 13,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                lineNumbers: 'on',
                renderLineHighlight: 'line',
                fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                padding: { top: 12 },
              }}
            />
          </div>
        </div>

        {/* Right — Console output */}
        <div className="w-72 flex-shrink-0 bg-gray-950 border-l border-white/10 flex flex-col">
          <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Console</span>
            <button
              onClick={() => { setOutput(''); setOutputError(''); }}
              className="text-gray-600 hover:text-gray-400 text-xs transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-2">
            {running && (
              <motion.div
                className="text-violet-400"
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ repeat: Infinity, duration: 0.9 }}
              >
                Running…
              </motion.div>
            )}
            {outputError && (
              <pre className="text-red-400 whitespace-pre-wrap break-words">{outputError}</pre>
            )}
            {output && (
              <pre className="text-emerald-300 whitespace-pre-wrap break-words">{output}</pre>
            )}
            {!running && !output && !outputError && (
              <p className="text-gray-700">Output will appear here…</p>
            )}
          </div>
        </div>
      </div>

      {/* Result Modal */}
      <AnimatePresence>
        {showModal && result && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />
            <motion.div
              className="relative z-10 bg-gray-900 border border-white/10 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl"
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, y: 30 }}
              transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            >
              <div className="text-center mb-6">
                <motion.div
                  className="text-6xl mb-4"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 300 }}
                >
                  {result.passed ? '🎉' : '💡'}
                </motion.div>
                <h2 className={`text-2xl font-black ${result.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {result.passed ? 'Challenge Passed!' : 'Not Quite Yet'}
                </h2>
                {result.score !== null && (
                  <p className="text-violet-300 text-lg font-bold mt-1">Score: {result.score}</p>
                )}
              </div>

              {result.explanation && (
                <p className="text-gray-400 text-sm text-center mb-4">{result.explanation}</p>
              )}

              <div className="bg-black/30 rounded-xl p-4 space-y-2 text-xs font-mono mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <span className={result.passed ? 'text-emerald-400' : 'text-red-400'}>{result.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Execution Time</span>
                  <span className="text-gray-300">{result.execution_time.toFixed(3)}s</span>
                </div>
              </div>

              {!result.passed && result.actual_output && (
                <div className="mb-4 text-xs">
                  <p className="text-gray-500 mb-1">Your output:</p>
                  <pre className="bg-black/40 rounded-lg p-3 text-red-300 overflow-auto max-h-24">
                    {result.actual_output}
                  </pre>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold transition-colors"
                >
                  Continue Editing
                </button>
                <button
                  onClick={() => router.push('/projects')}
                  className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold transition-colors"
                >
                  Back to Projects
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
