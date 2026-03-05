/**
 * API Types - Shared interfaces for API communication
 */

export interface User {
  id: number;
  email: string;
  username: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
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
  mode: ScenarioMode;
  difficulty: DifficultyLevel;
  order_index: number;
  hint?: string | null;
}

/** Full detail sent to the editor */
export interface ScenarioDetail extends ScenarioListItem {
  buggy_code: string;
}

export interface ScenarioListResponse {
  scenarios: ScenarioListItem[];
  total: number;
}

export interface ScenarioSubmitRequest {
  code: string;
}

export interface ScenarioSubmitResponse {
  passed: boolean;
  actual_output: string;
  expected_output: string;
  execution_time: number;
  attempts_count: number;
  explanation?: string | null;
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
