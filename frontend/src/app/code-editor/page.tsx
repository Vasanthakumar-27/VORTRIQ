'use client';

import { Suspense } from 'react';
import { VortLoader } from '@/components/VortLoader';
import { CodeEditorContent } from './editor-content';

export default function CodeEditorPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-dark-950 flex items-center justify-center"><VortLoader size="lg" /></div>}>
      <CodeEditorContent />
    </Suspense>
  );
}
