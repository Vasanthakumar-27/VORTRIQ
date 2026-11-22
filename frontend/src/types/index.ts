/**
 * API Types - Shared interfaces for API communication
 */

export interface User {
  id: number;
  email: string;
  username: string;
  is_active: boolean;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
  // Extended profile fields
  full_name?: string | null;
  phone?: string | null;
  location?: string | null;
  occupation?: string | null;
  company?: string | null;
  bio?: string | null;
  website?: string | null;
  avatar_url?: string | null;
  github?: string | null;
  linkedin?: string | null;
  gmail_contact?: string | null;
  // Gamification
  current_streak: number;
  longest_streak: number;
  total_xp: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
}

export interface ApiError {
  detail: string;
}

export interface CodeExecutionRequest {
  code: string;
  language?: string;
}

export interface CodeExecutionResponse {
  output: string;
  error: string;
  execution_time: number;
  status: "success" | "error" | "timeout" | "sandbox_error";
}

// ── Scenario types ─────────────────────────────────────────────────────────

export type ScenarioMode = "learning" | "practice" | "challenge";
export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

/** Compact card shown in listings */
export interface ScenarioListItem {
  id: number;
  title: string;
  description: string;
  bug_type: string;
  scenario_type?: string | null;
  time_limit?: number | null;      // seconds; null = no time limit
  mode: ScenarioMode;
  difficulty: DifficultyLevel;
  order_index: number;
  hint?: string | null;
  language?: string | null;
  languages_enabled?: string | string[] | null;
}

/** Full detail sent to the editor */
export interface ScenarioDetail extends ScenarioListItem {
  buggy_code: string;
  explanation?: string | null;
  hint?: string | null;
  expected_output?: string | null;
}

export interface ScenarioListResponse {
  scenarios: ScenarioListItem[];
  total: number;
}

export interface ScenarioSubmitRequest {
  code: string;
}

export interface ScoreBreakdown {
  score: number;
  base: number;
  time_penalty: number | null;
  hint_penalty: number;
  attempt_penalty: number;
}

export interface TestCaseResult {
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
  execution_time: number;
  error: string;
}

export interface AchievementNotification {
  key: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
}

export interface ScenarioSubmitResponse {
  passed: boolean;
  actual_output: string;
  expected_output: string;
  execution_time: number;
  attempts_count: number;
  hints_used: number;
  time_taken?: number | null;
  score?: number | null;
  score_breakdown?: ScoreBreakdown | null;
  explanation?: string | null;
  test_case_results?: TestCaseResult[] | null;
  new_achievements?: AchievementNotification[] | null;
  xp_gained?: number | null;
  streak?: number | null;
}

// ── Progress types ─────────────────────────────────────────────────────────

export interface ModeStats {
  solved: number;
  total: number;
}

export interface UserProgressStats {
  total_attempts: number;
  correct_count: number;
  accuracy_rate: number;
  scenarios_solved: number[];
  mode_stats: {
    learning: ModeStats;
    practice: ModeStats;
    challenge: ModeStats;
  };
}

export interface ScenarioTypeStats {
  attempts: number;
  solved: number;
  success_rate: number;
}

export interface PracticeStats {
  avg_solve_time: number | null;
  type_stats: Record<string, ScenarioTypeStats>;
  mode_avg_times: Record<string, number | null>;
}

// ── Leaderboard + Capability types ─────────────────────────────────────────

export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  username: string;
  total_score: number;
  simulations_completed: number;
  average_time: number | null;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
}

export interface CapabilityTrendItem {
  solved_at: string | null;
  score: number | null;
  scenario_title: string;
}

export interface CapabilityReport {
  avg_score: number | null;
  avg_solve_time: number | null;
  difficulty_achieved: string | null;
  trend: CapabilityTrendItem[];
}

// ── Submission history types ──────────────────────────────────────────

export interface SubmissionRecord {
  id: number;
  scenario_id: number | null;
  scenario_title: string | null;
  scenario_mode: string | null;
  language: string;
  passed: boolean;
  score: number | null;
  execution_time: number;
  attempts_count: number;
  hints_used: number;
  submitted_at: string;
}

export interface SubmissionListResponse {
  submissions: SubmissionRecord[];
  total: number;
}

// ── Achievement types ───────────────────────────────────────────────────

export interface Achievement {
  key: string;
  name: string;
  description: string;
  icon: string;
  xp_reward: number;
  category: string;
  earned: boolean;
  earned_at: string | null;
}

export interface UserAchievementsResponse {
  achievements: Achievement[];
  earned_count: number;
  total_count: number;
  total_xp_from_achievements: number;
}

// ── Admin types ───────────────────────────────────────────────────────

export interface ScenarioAdminDetail {
  id: number;
  title: string;
  description: string;
  bug_type: string;
  scenario_type: string | null;
  time_limit: number | null;
  mode: ScenarioMode;
  difficulty: DifficultyLevel;
  order_index: number;
  hint: string | null;
  buggy_code: string;
  expected_output: string;
  explanation: string | null;
  is_active: boolean;
  test_cases: string | null;
  language?: string;
  languages_enabled?: string | null;
  created_at: string;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
  total_xp: number;
  current_streak: number;
}

export interface MostSolvedItem {
  title: string;
  count: number;
}

export interface HardestItem {
  title: string;
  pass_rate: number;
}

export interface AdminAnalytics {
  total_users: number;
  active_users: number;
  most_solved: MostSolvedItem[];
  hardest: HardestItem[];
  language_distribution: Record<string, number>;
}

export interface ImportResult {
  imported: number;
  errors: string[];
}

// ── Project Challenge types ─────────────────────────────────────────────────

export interface ProjectChallengeListItem {
  id: number;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  entry_file: string;
  language: string;
  time_limit: number | null;
  order_index: number;
  skill_tags: string | null;
  is_active: boolean;
  created_at: string;
  file_names: string[];
}

export interface ProjectChallengeDetail extends ProjectChallengeListItem {
  project_files: string;
  expected_output: string;
  explanation: string | null;
  hint: string | null;
  bug_hints: string | null;
}

export interface ProjectSubmitRequest {
  submitted_files: Record<string, string>;
  time_taken?: number | null;
}

export interface ProjectSubmitResponse {
  passed: boolean;
  actual_output: string;
  expected_output: string;
  execution_time: number;
  error_output: string | null;
  score: number | null;
  explanation: string | null;
  status: string;
}

// ── Feedback types ──────────────────────────────────────────────────────────

export type FeedbackCategory = 'bug_report' | 'feature_request' | 'content_issue' | 'general' | 'praise';
export type FeedbackStatus = 'open' | 'in_review' | 'resolved' | 'closed';

export interface FeedbackItem {
  id: number;
  user_id: number;
  category: FeedbackCategory;
  subject: string;
  body: string;
  scenario_id: number | null;
  project_challenge_id: number | null;
  status: FeedbackStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

// ── Skill stats types ───────────────────────────────────────────────────────

export interface SkillStats {
  debugging: number;
  algorithm_thinking: number;
  system_design: number;
  performance_optimization: number;
  total_attempts: number;
  project_attempts: number;
}
