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
