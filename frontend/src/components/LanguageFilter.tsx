'use client';

import { useState } from 'react';

interface LanguageFilterProps {
  selectedLanguage: string;
  onLanguageChange: (language: string) => void;
}

const LANGUAGES = [
  { value: 'all', label: 'All Languages' },
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
];

export function LanguageFilter({ selectedLanguage, onLanguageChange }: LanguageFilterProps) {
  return (
    <div className="flex flex-wrap gap-2 mb-6">
      <span className="text-sm font-semibold text-gray-400 self-center">Language:</span>
      <div className="flex flex-wrap gap-2">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.value}
            onClick={() => onLanguageChange(lang.value)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
              selectedLanguage === lang.value
                ? 'btn-primary'
                : 'btn-outline'
            }`}
          >
            {lang.label}
          </button>
        ))}
      </div>
    </div>
  );
}
