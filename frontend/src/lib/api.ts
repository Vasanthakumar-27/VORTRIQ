/**
 * API Client - Centralized API communication layer
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import Cookies from 'js-cookie';
import { AuthToken, User, LoginCredentials, RegisterData, ApiError, ScenarioDetail, ScenarioListResponse, ScenarioSubmitResponse, UserProgressStats, PracticeStats, LeaderboardResponse, CapabilityReport, SubmissionListResponse, UserAchievementsResponse, ScenarioAdminDetail, AdminUser, AdminAnalytics, ImportResult, ProjectChallengeListItem, ProjectChallengeDetail, ProjectSubmitRequest, ProjectSubmitResponse, FeedbackItem, SkillStats } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const TOKEN_KEY = 'vortriq_token';

// Create axios instance with default config
const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 15000, // 15 s — prevents infinite "Signing in..." if the server is unreachable
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = Cookies.get(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      // Clear token on unauthorized
      Cookies.remove(TOKEN_KEY);
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Authentication API
 */
export const authApi = {
  /**
   * Register a new user
   */
  register: async (data: RegisterData): Promise<User> => {
    const response = await apiClient.post<User>('/api/v1/auth/register', data);
    return response.data;
  },

  /**
   * Login user and store token
   */
  login: async (credentials: LoginCredentials): Promise<AuthToken> => {
    const formData = new URLSearchParams();
    formData.append('username', credentials.email); // OAuth2 expects 'username'
    formData.append('password', credentials.password);

    const response = await apiClient.post<AuthToken>('/api/v1/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    // Store token in cookie
    Cookies.set(TOKEN_KEY, response.data.access_token, {
      expires: 1, // 1 day
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    return response.data;
  },

  /**
   * Get current user profile
   */
  getMe: async (): Promise<User> => {
    const response = await apiClient.get<User>('/api/v1/auth/me');
    return response.data;
  },

  /**
   * Verify token validity
   */
  verifyToken: async (): Promise<boolean> => {
    try {
      await apiClient.get('/api/v1/auth/verify');
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Logout user - clear token
   */
  logout: (): void => {
    Cookies.remove(TOKEN_KEY);
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: (): boolean => {
    return !!Cookies.get(TOKEN_KEY);
  },

  /**
   * Get stored token
   */
  getToken: (): string | undefined => {
    return Cookies.get(TOKEN_KEY);
  },
};

/**
 * Profile API
 */
export interface UpdateProfileData {
  full_name?: string;
  phone?: string;
  location?: string;
  occupation?: string;
  company?: string;
  bio?: string;
  website?: string;
  github?: string;
  linkedin?: string;
  gmail_contact?: string;
}

export interface ChangePasswordData {
  current_password: string;
  new_password: string;
}

export const profileApi = {
  /**
   * Update user profile
   */
  updateProfile: async (data: UpdateProfileData): Promise<User> => {
    const response = await apiClient.put<User>('/api/v1/auth/profile', data);
    return response.data;
  },

  /**
   * Change user password
   */
  changePassword: async (data: ChangePasswordData): Promise<void> => {
    await apiClient.post('/api/v1/auth/change-password', data);
  },

  /**
   * Upload avatar
   */
  uploadAvatar: async (file: File): Promise<{ avatar_url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<{ avatar_url: string }>('/api/v1/auth/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Get user profile details
   */
  getProfile: async (): Promise<User> => {
    const response = await apiClient.get<User>('/api/v1/auth/profile');
    return response.data;
  },
};

// ── Scenario API ───────────────────────────────────────────────────────────

export const scenarioApi = {
  list: async (mode?: string, language?: string): Promise<ScenarioListResponse> => {
    const params: Record<string, string> = {};
    if (mode) params.mode = mode;
    if (language) params.language = language;
    const response = await apiClient.get<ScenarioListResponse>('/api/v1/scenarios', { params });
    return response.data;
  },

  get: async (id: number): Promise<ScenarioDetail> => {
    const response = await apiClient.get<ScenarioDetail>(`/api/v1/scenarios/${id}`);
    return response.data;
  },

  submit: async (id: number, code: string, hintsUsed = 0, timeTaken?: number, language = 'python'): Promise<ScenarioSubmitResponse> => {
    const response = await apiClient.post<ScenarioSubmitResponse>(
      `/api/v1/scenarios/${id}/submit`,
      { code, hints_used: hintsUsed, time_taken: timeTaken ?? null, language }
    );
    return response.data;
  },
};

// ── Progress API ───────────────────────────────────────────────────────────

export const progressApi = {
  getMyStats: async (): Promise<UserProgressStats> => {
    const response = await apiClient.get<UserProgressStats>('/api/v1/progress/me');
    return response.data;
  },

  getPracticeStats: async (): Promise<PracticeStats> => {
    const response = await apiClient.get<PracticeStats>('/api/v1/progress/practice-stats');
    return response.data;
  },

  getLeaderboard: async (): Promise<LeaderboardResponse> => {
    const response = await apiClient.get<LeaderboardResponse>('/api/v1/progress/leaderboard');
    return response.data;
  },

  getCapabilityReport: async (): Promise<CapabilityReport> => {
    const response = await apiClient.get<CapabilityReport>('/api/v1/progress/capability-report');
    return response.data;
  },
};

// ── Submission History API ─────────────────────────────────────────────────

export const submissionsApi = {
  getMyHistory: async (limit = 30, offset = 0): Promise<SubmissionListResponse> => {
    const response = await apiClient.get<SubmissionListResponse>('/api/v1/submissions/me', {
      params: { limit, offset },
    });
    return response.data;
  },
};

// ── Achievements API ───────────────────────────────────────────────────────

export const achievementsApi = {
  getMyAchievements: async (): Promise<UserAchievementsResponse> => {
    const response = await apiClient.get<UserAchievementsResponse>('/api/v1/achievements/me');
    return response.data;
  },
};

// ── Password Reset API ─────────────────────────────────────────────────────

export const passwordApi = {
  forgotPassword: async (email: string): Promise<{ message: string; reset_token?: string }> => {
    const response = await apiClient.post('/api/v1/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, new_password: string): Promise<{ message: string }> => {
    const response = await apiClient.post('/api/v1/auth/reset-password', { token, new_password });
    return response.data;
  },
};

// ── Admin API ──────────────────────────────────────────────────────────────

export const adminApi = {
  listScenarios: async (mode?: string): Promise<ScenarioAdminDetail[]> => {
    const params = mode ? { mode } : {};
    const response = await apiClient.get<ScenarioAdminDetail[]>('/api/v1/admin/scenarios', { params });
    return response.data;
  },

  getScenario: async (id: number): Promise<ScenarioAdminDetail> => {
    const response = await apiClient.get<ScenarioAdminDetail>(`/api/v1/admin/scenarios/${id}`);
    return response.data;
  },

  createScenario: async (data: Partial<ScenarioAdminDetail>): Promise<ScenarioAdminDetail> => {
    const response = await apiClient.post<ScenarioAdminDetail>('/api/v1/admin/scenarios', data);
    return response.data;
  },

  updateScenario: async (id: number, data: Partial<ScenarioAdminDetail>): Promise<ScenarioAdminDetail> => {
    const response = await apiClient.put<ScenarioAdminDetail>(`/api/v1/admin/scenarios/${id}`, data);
    return response.data;
  },

  deleteScenario: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/v1/admin/scenarios/${id}`);
  },

  toggleAdmin: async (userId: number): Promise<{ user_id: number; is_admin: boolean }> => {
    const response = await apiClient.post(`/api/v1/admin/users/${userId}/toggle-admin`);
    return response.data;
  },

  // User management
  listUsers: async (): Promise<AdminUser[]> => {
    const response = await apiClient.get<AdminUser[]>('/api/v1/admin/users');
    return response.data;
  },

  banUser: async (userId: number): Promise<{ user_id: number; is_active: boolean }> => {
    const response = await apiClient.post(`/api/v1/admin/users/${userId}/ban`);
    return response.data;
  },

  resetAttempts: async (userId: number): Promise<{ user_id: number; deleted_attempts: number }> => {
    const response = await apiClient.post(`/api/v1/admin/users/${userId}/reset-attempts`);
    return response.data;
  },

  // Analytics
  getAnalytics: async (): Promise<AdminAnalytics> => {
    const response = await apiClient.get<AdminAnalytics>('/api/v1/admin/analytics');
    return response.data;
  },

  // Dataset import
  importProblems: async (problems: object[]): Promise<ImportResult> => {
    const response = await apiClient.post<ImportResult>('/api/v1/admin/import', { problems });
    return response.data;
  },

  importFromContent: async (): Promise<ImportResult> => {
    const response = await apiClient.post<ImportResult>('/api/v1/admin/import-content');
    return response.data;
  },

  setAllLanguages: async (languages_enabled: string | null): Promise<{ updated: number; languages_enabled: string | null }> => {
    const response = await apiClient.post<{ updated: number; languages_enabled: string | null }>(
      '/api/v1/admin/set-all-languages',
      { languages_enabled }
    );
    return response.data;
  },

  // Per-scenario language config
  setScenarioLanguages: async (id: number, languages_enabled: string | null): Promise<ScenarioAdminDetail> => {
    const response = await apiClient.put<ScenarioAdminDetail>(`/api/v1/admin/scenarios/${id}/languages`, { languages_enabled });
    return response.data;
  },

  // Import scenarios from JSON file
  importScenariosFromFile: async (file: File): Promise<{ added: number; updated: number; skipped: number; errors: string[] }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<{ added: number; updated: number; skipped: number; errors: string[] }>(
      '/api/v1/admin/import-scenarios',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Project challenge CRUD
  listProjects: async (): Promise<ProjectChallengeDetail[]> => {
    const response = await apiClient.get<ProjectChallengeDetail[]>('/api/v1/admin/projects');
    return response.data;
  },

  createProject: async (data: Partial<ProjectChallengeDetail>): Promise<ProjectChallengeDetail> => {
    const response = await apiClient.post<ProjectChallengeDetail>('/api/v1/admin/projects', data);
    return response.data;
  },

  updateProject: async (id: number, data: Partial<ProjectChallengeDetail>): Promise<ProjectChallengeDetail> => {
    const response = await apiClient.put<ProjectChallengeDetail>(`/api/v1/admin/projects/${id}`, data);
    return response.data;
  },

  deleteProject: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/v1/admin/projects/${id}`);
  },
};

// ── Projects API ───────────────────────────────────────────────────────────

export const projectsApi = {
  list: async (difficulty?: string, language?: string): Promise<ProjectChallengeListItem[]> => {
    const params: Record<string, string> = {};
    if (difficulty) params.difficulty = difficulty;
    if (language) params.language = language;
    const response = await apiClient.get<ProjectChallengeListItem[]>('/api/v1/projects', { params });
    return response.data;
  },

  get: async (id: number): Promise<ProjectChallengeDetail> => {
    const response = await apiClient.get<ProjectChallengeDetail>(`/api/v1/projects/${id}`);
    return response.data;
  },

  run: async (id: number, data: ProjectSubmitRequest): Promise<ProjectSubmitResponse> => {
    const response = await apiClient.post<ProjectSubmitResponse>(`/api/v1/projects/${id}/run`, data);
    return response.data;
  },

  submit: async (id: number, data: ProjectSubmitRequest): Promise<ProjectSubmitResponse> => {
    const response = await apiClient.post<ProjectSubmitResponse>(`/api/v1/projects/${id}/submit`, data);
    return response.data;
  },
};

// ── Feedback API ───────────────────────────────────────────────────────────

export const feedbackApi = {
  submit: async (data: { category: string; subject: string; body: string; scenario_id?: number; project_challenge_id?: number }): Promise<FeedbackItem> => {
    const response = await apiClient.post<FeedbackItem>('/api/v1/feedback', data);
    return response.data;
  },

  getMine: async (): Promise<FeedbackItem[]> => {
    const response = await apiClient.get<FeedbackItem[]>('/api/v1/feedback/mine');
    return response.data;
  },

  adminGetAll: async (status?: string, category?: string): Promise<FeedbackItem[]> => {
    const response = await apiClient.get<FeedbackItem[]>('/api/v1/feedback/admin/all', {
      params: { fb_status: status, category },
    });
    return response.data;
  },

  adminUpdate: async (id: number, data: { status?: string; admin_note?: string }): Promise<FeedbackItem> => {
    const response = await apiClient.patch<FeedbackItem>(`/api/v1/feedback/admin/${id}`, data);
    return response.data;
  },
};

// ── Skills API ─────────────────────────────────────────────────────────────

export const skillsApi = {
  getMySkills: async (): Promise<SkillStats> => {
    const response = await apiClient.get<SkillStats>('/api/v1/progress/skill-stats');
    return response.data;
  },
};

export default apiClient;
