'use client';

import { useState, useEffect } from 'react';
import { scenarioApi } from '@/lib/api';
import { ScenarioListItem } from '@/types';
import { LanguageFilter } from './LanguageFilter';
import { AlertCircle, Loader } from 'lucide-react';

interface ScenarioGridProps {
  mode: 'learning' | 'practice' | 'challenge';
  title?: string;
}

const DIFFICULTY_COLORS = {
  beginner: 'bg-green-500/15 text-green-300 border-green-500/30',
  intermediate: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  advanced: 'bg-red-500/15 text-red-300 border-red-500/30',
};

export function ScenarioGrid({ mode, title }: ScenarioGridProps) {
  const [scenarios, setScenarios] = useState<ScenarioListItem[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchScenarios = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await scenarioApi.list(mode, selectedLanguage === 'all' ? undefined : selectedLanguage);
        setScenarios(data.scenarios || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load scenarios');
        setScenarios([]);
      } finally {
        setLoading(false);
      }
    };

    fetchScenarios();
  }, [mode, selectedLanguage]);

  return (
    <div className="space-y-6">
      {title && (
        <div>
          <h2 className="text-2xl font-bold text-beige-100 mb-2">
            {title}
          </h2>
          <p className="text-beige-300">
            {mode === 'learning' && 'Learn debugging concepts with guided scenarios'}
            {mode === 'practice' && 'Practice your debugging skills with varied challenges'}
            {mode === 'challenge' && 'Test your mastery with real-world problems'}
          </p>
        </div>
      )}

      {/* Language Filter */}
      <LanguageFilter
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
      />

      {/* Error state */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
          <div>
            <h3 className="font-semibold text-red-300">Error loading scenarios</h3>
            <p className="text-sm text-red-200">{error}</p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="p-4 bg-beige-200/10 rounded-lg animate-pulse h-20" />
          ))}
        </div>
      )}

      {/* Scenarios list */}
      {!loading && scenarios.length > 0 && (
        <div className="space-y-3">
          {scenarios.map((scenario) => (
            <a
              key={scenario.id}
              href={`/scenarios/${scenario.id}?mode=${mode}`}
              className="group card-hover p-4 cursor-pointer transition-all"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-beige-100 group-hover:text-secondary-300 transition-colors truncate">
                    {scenario.title}
                  </h3>
                  <p className="text-sm text-beige-300 mt-1 line-clamp-2">
                    {scenario.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="badge badge-secondary text-xs whitespace-nowrap">
                    {scenario.language}
                  </span>
                  <span
                    className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      DIFFICULTY_COLORS[scenario.difficulty as keyof typeof DIFFICULTY_COLORS] ||
                      'bg-gray-500/15 text-gray-300 border-gray-500/30'
                    }`}
                  >
                    {scenario.difficulty.charAt(0).toUpperCase() + scenario.difficulty.slice(1)}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && scenarios.length === 0 && !error && (
        <div className="text-center py-12">
          <h3 className="text-lg font-semibold text-beige-200 mb-2">
            No scenarios found
          </h3>
          <p className="text-beige-400">
            {selectedLanguage !== 'all'
              ? 'Try selecting a different language'
              : 'Check back soon for new scenarios'}
          </p>
        </div>
      )}
    </div>
  );
}
