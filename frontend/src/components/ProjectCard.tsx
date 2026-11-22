'use client';

import Link from 'next/link';
import { Code2, Target, Clock } from 'lucide-react';

interface ProjectCardProps {
  id: number;
  title: string;
  description: string;
  language: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTime: number; // in minutes
}

const DIFFICULTY_COLORS = {
  beginner: 'bg-green-500/15 text-green-300 border-green-500/30',
  intermediate: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  advanced: 'bg-red-500/15 text-red-300 border-red-500/30',
};

export function ProjectCard({
  id,
  title,
  description,
  language,
  difficulty,
  estimatedTime,
}: ProjectCardProps) {
  return (
    <Link href={`/projects/${id}`}>
      <div className="card-hover group cursor-pointer">
        <div className="space-y-4">
          {/* Header with language badge */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-beige-100 group-hover:text-secondary-300 transition-colors">
                {title}
              </h3>
            </div>
            <span className="badge badge-secondary text-xs font-medium whitespace-nowrap">
              {language}
            </span>
          </div>

          {/* Description */}
          <p className="text-sm text-beige-300 line-clamp-2">
            {description}
          </p>

          {/* Footer with difficulty and estimated time */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-beige-200/10">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                DIFFICULTY_COLORS[difficulty]
              }`}
            >
              <Target size={14} className="mr-1.5" />
              {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-beige-400">
              <Clock size={14} />
              <span>~{estimatedTime} min</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
