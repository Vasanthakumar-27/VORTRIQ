'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi } from '@/lib/api';
import { Upload, Download, CheckCircle2, AlertCircle, FileJson } from 'lucide-react';
import toast from 'react-hot-toast';

interface ImportStatus {
  isLoading: boolean;
  added: number | null;
  updated: number | null;
  skipped: number | null;
  errors: string[];
}

const EXAMPLE_JSON = `[
  {
    "title": "Fix Divide by Zero Error",
    "description": "Debug the function that crashes when dividing by zero",
    "buggy_code": "def divide(a, b):\\n    return a / b",
    "expected_output": "Should return None or raise ValueError",
    "hint": "Check if the divisor is zero before division",
    "explanation": "Always validate input before performing division to avoid ZeroDivisionError",
    "bug_type": "ZeroDivisionError",
    "mode": "learning",
    "difficulty": "beginner",
    "language": "python",
    "order_index": 1
  },
  {
    "title": "Off-by-One Loop Error",
    "description": "Fix the loop that processes array incorrectly",
    "buggy_code": "function processArray(arr) {\\n  for(let i = 0; i <= arr.length; i++) {\\n    console.log(arr[i]);\\n  }\\n}",
    "expected_output": "Print all array elements without error",
    "hint": "Array indices are 0-based and the condition should use <, not <=",
    "explanation": "Loop condition should be i < arr.length, not i <= arr.length",
    "bug_type": "IndexError",
    "mode": "practice",
    "difficulty": "beginner",
    "language": "javascript",
    "order_index": 2
  }
]`;

export default function ImportScenariosPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [status, setStatus] = useState<ImportStatus>({
    isLoading: false,
    added: null,
    updated: null,
    skipped: null,
    errors: [],
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showExample, setShowExample] = useState(false);

  // Verify admin access
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !user?.is_admin)) {
      router.push('/');
    }
  }, [authLoading, isAuthenticated, user, router]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (!file.name.endsWith('.json')) {
        toast.error('Please select a JSON file');
        return;
      }
      setSelectedFile(file);
      setStatus({ isLoading: false, added: null, updated: null, skipped: null, errors: [] });
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    setStatus({ ...status, isLoading: true });

    try {
      const result = await adminApi.importScenariosFromFile(selectedFile);
      setStatus({
        isLoading: false,
        added: result.added,
        updated: result.updated,
        skipped: result.skipped,
        errors: result.errors,
      });

      if (result.added > 0 || result.updated > 0) {
        toast.success(`✅ Import complete! Added ${result.added}, Updated ${result.updated}`);
      } else {
        toast.error('No scenarios were imported');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Import failed';
      setStatus({
        isLoading: false,
        added: null,
        updated: null,
        skipped: null,
        errors: [message],
      });
      toast.error(`Error: ${message}`);
    }
  };

  const downloadExample = () => {
    const blob = new Blob([EXAMPLE_JSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'example-scenarios.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Example file downloaded');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-primary-900 flex items-center justify-center">
        <div className="text-beige-100">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated || !user?.is_admin) {
    return null;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-900/50 via-primary-900/30 to-primary-900/50">
      {/* Background orbs */}
      <div className="orb orb-primary -top-40 -left-40 w-96 h-96" />
      <div className="orb orb-secondary -bottom-40 -right-40 w-96 h-96" />

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 text-beige-100">
            <span className="gradient-text">Import Scenarios</span>
          </h1>
          <p className="text-beige-300">
            Upload a JSON file to import new scenarios into the platform. They'll be immediately available to all users.
          </p>
        </div>

        {/* Main card */}
        <div className="card space-y-6">
          {/* File upload section */}
          <div className="space-y-4">
            <label className="block text-sm font-semibold text-beige-100">
              Select JSON File
            </label>

            <div className="border-2 border-dashed border-beige-200/30 rounded-xl p-8 hover:border-secondary-500/40 transition-colors cursor-pointer group"
              onClick={() => document.getElementById('file-input')?.click()}>
              <input
                id="file-input"
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div className="flex flex-col items-center gap-3 group-hover:text-secondary-300 transition-colors">
                <Upload size={32} className="text-secondary-300" />
                {selectedFile ? (
                  <>
                    <p className="text-beige-100 font-semibold">{selectedFile.name}</p>
                    <p className="text-sm text-beige-300">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                  </>
                ) : (
                  <>
                    <p className="text-beige-100 font-semibold">Click to select or drag & drop</p>
                    <p className="text-sm text-beige-300">JSON file with scenario data</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Import button */}
          <button
            onClick={handleImport}
            disabled={!selectedFile || status.isLoading}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status.isLoading ? 'Importing...' : 'Import Scenarios'}
          </button>

          {/* Results section */}
          {status.added !== null && (
            <div className="space-y-4">
              <div className="bg-green-500/15 border border-green-500/30 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <h3 className="font-semibold text-green-300">Import Successful</h3>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-green-200/70">Added</p>
                    <p className="text-2xl font-bold text-green-300">{status.added}</p>
                  </div>
                  <div>
                    <p className="text-green-200/70">Updated</p>
                    <p className="text-2xl font-bold text-green-300">{status.updated}</p>
                  </div>
                  <div>
                    <p className="text-green-200/70">Skipped</p>
                    <p className="text-2xl font-bold text-green-300">{status.skipped}</p>
                  </div>
                </div>
              </div>

              {/* Errors section */}
              {status.errors.length > 0 && (
                <div className="bg-yellow-500/15 border border-yellow-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400" />
                    <h3 className="font-semibold text-yellow-300">
                      {status.errors.length} Warning{status.errors.length !== 1 ? 's' : ''}
                    </h3>
                  </div>
                  <ul className="space-y-2 text-sm text-yellow-200 max-h-48 overflow-y-auto">
                    {status.errors.map((error, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="text-yellow-400 flex-shrink-0">•</span>
                        <span>{error}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Helper section */}
          <div className="border-t border-beige-200/10 pt-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-beige-100 mb-3">
                JSON Format Example
              </h3>
              <p className="text-sm text-beige-300 mb-3">
                Your JSON file should be an array of scenario objects:
              </p>
            </div>

            {/* Toggle example button */}
            <button
              onClick={() => setShowExample(!showExample)}
              className="btn-outline w-full flex items-center justify-center gap-2"
            >
              <FileJson size={16} />
              {showExample ? 'Hide' : 'Show'} Example
            </button>

            {/* Example code block */}
            {showExample && (
              <div className="bg-primary-900/50 border border-beige-200/10 rounded-lg p-4 overflow-x-auto">
                <pre className="text-xs text-beige-300 font-mono whitespace-pre-wrap break-words max-h-96 overflow-y-auto">
                  {EXAMPLE_JSON}
                </pre>
              </div>
            )}

            {/* Download example button */}
            <button
              onClick={downloadExample}
              className="btn-secondary w-full flex items-center justify-center gap-2"
            >
              <Download size={16} />
              Download Example JSON
            </button>
          </div>

          {/* Required fields documentation */}
          <div className="bg-primary-900/50 border border-beige-200/10 rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-beige-100 text-sm">Required Fields</h3>
            <div className="space-y-2 text-xs text-beige-300">
              <p><span className="text-secondary-300 font-mono">title</span> - Scenario title (unique identifier)</p>
              <p><span className="text-secondary-300 font-mono">description</span> - What the user should fix</p>
              <p><span className="text-secondary-300 font-mono">buggy_code</span> - Code with the bug</p>
              <p><span className="text-secondary-300 font-mono">expected_output</span> - What correct code should output</p>
              <p><span className="text-secondary-300 font-mono">mode</span> - learning, practice, or challenge</p>
              <p><span className="text-secondary-300 font-mono">difficulty</span> - beginner, intermediate, or advanced</p>
            </div>
            <h3 className="font-semibold text-beige-100 text-sm pt-3">Optional Fields</h3>
            <div className="space-y-2 text-xs text-beige-300">
              <p><span className="text-secondary-300 font-mono">hint</span> - Hint for users</p>
              <p><span className="text-secondary-300 font-mono">explanation</span> - Solution explanation</p>
              <p><span className="text-secondary-300 font-mono">bug_type</span> - Type of bug (e.g., ZeroDivisionError)</p>
              <p><span className="text-secondary-300 font-mono">language</span> - python, javascript, java, or cpp</p>
              <p><span className="text-secondary-300 font-mono">order_index</span> - Display order (default: 99)</p>
            </div>
          </div>
        </div>

        {/* Back button */}
        <div className="mt-8">
          <button
            onClick={() => router.back()}
            className="btn-ghost"
          >
            ← Back
          </button>
        </div>
      </div>
    </main>
  );
}
