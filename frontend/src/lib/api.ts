/**
 * API Client - Centralized API communication layer
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import Cookies from 'js-cookie';
import { AuthToken, User, LoginCredentials, RegisterData, ApiError, ScenarioDetail, ScenarioListResponse, ScenarioSubmitResponse, UserProgressStats } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const TOKEN_KEY = 'vortriq_token';

// Create axios instance with default config
const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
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
  list: async (mode?: string): Promise<ScenarioListResponse> => {
    const params = mode ? { mode } : {};
    const response = await apiClient.get<ScenarioListResponse>('/api/v1/scenarios', { params });
    return response.data;
  },

  get: async (id: number): Promise<ScenarioDetail> => {
    const response = await apiClient.get<ScenarioDetail>(`/api/v1/scenarios/${id}`);
    return response.data;
  },

  submit: async (id: number, code: string): Promise<ScenarioSubmitResponse> => {
    const response = await apiClient.post<ScenarioSubmitResponse>(
      `/api/v1/scenarios/${id}/submit`,
      { code }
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
};

export default apiClient;
