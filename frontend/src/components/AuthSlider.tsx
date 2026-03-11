'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye, EyeOff, AlertCircle, CheckCircle2,
  ArrowLeft, Code2, Bug, Timer, Sparkles, ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AxiosError } from 'axios';
import { ApiError } from '@/types';
import DecryptedText from './DecryptedText';
import { VortLoader } from './VortLoader';
import VariableProximity from './VariableProximity';


const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z
  .object({
    email: z.string().email('Please enter a valid email address'),
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Username must be at most 50 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'One uppercase letter')
      .regex(/[a-z]/, 'One lowercase letter')
      .regex(/\d/, 'One digit'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

const passwordRequirements = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'One digit',             test: (p: string) => /\d/.test(p) },
];


function BrandPanel({ isSignIn, onSwitch }: { isSignIn: boolean; onSwitch: () => void }) {
  const brandRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative h-full flex flex-col items-center justify-center px-12 text-center overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800">
      {/* Grid overlay */}
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      {/* Glow orbs */}
      <div className="absolute -top-24 -right-24 w-80 h-80 bg-secondary-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-secondary-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-sm w-full">
        {/* Logo */}
        <Link href="/" className="inline-flex items-center gap-3 mb-10 group">
          <div className="w-11 h-11 bg-gradient-to-br from-secondary-400 to-secondary-600 rounded-xl shadow-lg shadow-secondary-500/30 group-hover:scale-105 transition-transform" />
          <span className="text-3xl font-bold text-beige-100 tracking-tight">VORTRIQ</span>
        </Link>

        {/* Dynamic headline */}
        <h2 className="text-4xl font-extrabold text-beige-50 mb-4 leading-tight">
          {isSignIn ? (
            <DecryptedText text="New here?" animateOn="view" speed={30} className="text-beige-50" />
          ) : (
            <DecryptedText text="Welcome back!" animateOn="view" speed={30} className="text-beige-50" />
          )}
        </h2>

        <div ref={brandRef} className="mb-8 cursor-default">
          <VariableProximity
            label={
              isSignIn
                ? 'Join engineers building real debugging skills — one simulation at a time.'
                : 'Continue your real-world engineering training journey.'
            }
            className="text-beige-300 text-base leading-relaxed block"
            fromFontVariationSettings="'wght' 400, 'opsz' 9"
            toFontVariationSettings="'wght' 700, 'opsz' 40"
            containerRef={brandRef as React.RefObject<HTMLElement>}
            radius={160}
            falloff="ease"
          />
        </div>

        {/* Feature bullets */}
        <div className="space-y-3 mb-10 text-left">
          {[
            { icon: Code2, text: 'Guided learning with step-by-step explanations' },
            { icon: Bug,   text: 'Real Python production bug simulations' },
            { icon: Timer, text: 'Timed challenges to sharpen your skills' },
          ].map(({ icon: Icon, text }, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-secondary-500/20 flex items-center justify-center flex-shrink-0">
                <Icon size={14} className="text-secondary-300" />
              </div>
              <span className="text-beige-400 text-sm">{text}</span>
            </div>
          ))}
        </div>

        {/* Switch CTA */}
        <button
          onClick={onSwitch}
          className="btn-accent w-full py-3 flex items-center justify-center gap-2"
        >
          <ChevronRight size={16} />
          <DecryptedText
            text={isSignIn ? 'Create an Account' : 'Sign In Instead'}
            animateOn="hover"
            speed={20}
          />
        </button>

        <Link
          href="/"
          className="inline-flex items-center gap-2 mt-6 text-beige-400 hover:text-beige-200 text-sm transition-colors"
        >
          <ArrowLeft size={14} />
          Back to home
        </Link>
      </div>
    </div>
  );
}


function SignInForm({ onSwitch }: { onSwitch: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<LoginFormData>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginFormData) => {
    setError(null);
    try {
      await login(data.email, data.password);
    } catch (err) {
      const axiosError = err as AxiosError<ApiError>;
      setError(axiosError.response?.data?.detail || 'Login failed. Please try again.');
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto py-12">
      <h1 className="text-3xl font-bold text-beige-100 mb-2">
        <DecryptedText text="Welcome back" animateOn="view" speed={30} />
      </h1>
      <p className="text-beige-400 mb-8 text-sm">Sign in to continue your training</p>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 flex items-center gap-3 animate-fade-in">
          <AlertCircle className="text-red-400 flex-shrink-0" size={18} />
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-beige-200 mb-2">Email</label>
          <input
            {...register('email')}
            type="email"
            className="input-field"
            placeholder="you@example.com"
            disabled={isSubmitting}
          />
          {errors.email && <p className="mt-2 text-xs text-red-400">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-beige-200 mb-2">Password</label>
          <div className="relative">
            <input
              {...register('password')}
              type={showPassword ? 'text' : 'password'}
              className="input-field pr-12"
              placeholder="Enter your password"
              disabled={isSubmitting}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-beige-400 hover:text-beige-200 transition-colors"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <p className="mt-2 text-xs text-red-400">{errors.password.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-accent w-full py-4 flex items-center justify-center gap-2 text-base"
        >
          {isSubmitting ? (
            <><VortLoader size="sm" /> Signing in…</>
          ) : (
            <><Sparkles size={16} /><DecryptedText text="Sign In" animateOn="hover" speed={20} /></>
          )}
        </button>
      </form>

      <div className="flex items-center justify-between mt-4">
        <Link
          href="/forgot-password"
          className="text-xs text-beige-500 hover:text-beige-300 transition-colors"
        >
          Forgot password?
        </Link>
      </div>

      <p className="mt-6 text-center text-beige-400 text-sm">
        Don&apos;t have an account?{' '}
        <button
          onClick={onSwitch}
          className="text-secondary-400 hover:text-secondary-300 font-semibold transition-colors"
        >
          <DecryptedText text="Create one" animateOn="hover" speed={20} />
        </button>
      </p>
    </div>
  );
}


function SignUpForm({ onSwitch }: { onSwitch: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register: registerUser, isLoading } = useAuth();

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } =
    useForm<RegisterFormData>({ resolver: zodResolver(registerSchema) });

  const password = watch('password', '');

  const onSubmit = async (data: RegisterFormData) => {
    setError(null);
    try {
      await registerUser(data.email, data.username, data.password);
    } catch (err) {
      const axiosError = err as AxiosError<ApiError>;
      setError(axiosError.response?.data?.detail || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto py-8">
      <h1 className="text-3xl font-bold text-beige-100 mb-2">
        <DecryptedText text="Create account" animateOn="view" speed={30} />
      </h1>
      <p className="text-beige-400 mb-6 text-sm">Start your real-world training journey</p>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-4 flex items-center gap-3 animate-fade-in">
          <AlertCircle className="text-red-400 flex-shrink-0" size={18} />
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-beige-200 mb-1.5">Email</label>
          <input {...register('email')} type="email" className="input-field" placeholder="you@example.com" disabled={isSubmitting} />
          {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-beige-200 mb-1.5">Username</label>
          <input {...register('username')} type="text" className="input-field" placeholder="yourhandle" disabled={isSubmitting} />
          {errors.username && <p className="mt-1 text-xs text-red-400">{errors.username.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-beige-200 mb-1.5">Password</label>
          <div className="relative">
            <input {...register('password')} type={showPassword ? 'text' : 'password'} className="input-field pr-12" placeholder="Create password" disabled={isSubmitting} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-beige-400 hover:text-beige-200 transition-colors">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
          {password && (
            <div className="mt-2 grid grid-cols-2 gap-1">
              {passwordRequirements.map((req) => (
                <div key={req.label} className={`flex items-center gap-1.5 text-xs transition-colors ${req.test(password) ? 'text-green-400' : 'text-beige-500'}`}>
                  <CheckCircle2 size={10} className={req.test(password) ? 'text-green-400' : 'text-beige-600'} />
                  {req.label}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-beige-200 mb-1.5">Confirm Password</label>
          <div className="relative">
            <input {...register('confirmPassword')} type={showConfirm ? 'text' : 'password'} className="input-field pr-12" placeholder="Repeat password" disabled={isSubmitting} />
            <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 top-1/2 -translate-y-1/2 text-beige-400 hover:text-beige-200 transition-colors">
              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.confirmPassword && <p className="mt-1 text-xs text-red-400">{errors.confirmPassword.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || isLoading}
          className="btn-accent w-full py-4 flex items-center justify-center gap-2 text-base"
        >
          {isSubmitting || isLoading ? (
            <><VortLoader size="sm" /> Creating account…</>
          ) : (
            <><Sparkles size={16} /><DecryptedText text="Create Account" animateOn="hover" speed={20} /></>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-beige-400 text-sm">
        Already have an account?{' '}
        <button
          onClick={onSwitch}
          className="text-secondary-400 hover:text-secondary-300 font-semibold transition-colors"
        >
          <DecryptedText text="Sign In" animateOn="hover" speed={20} />
        </button>
      </p>
    </div>
  );
}


interface AuthSliderProps {
  initialMode?: 'signin' | 'signup';
}

export default function AuthSlider({ initialMode = 'signin' }: AuthSliderProps) {
  const [isSignIn, setIsSignIn] = useState(initialMode === 'signin');

  return (
    <div className="min-h-screen bg-primary-900 overflow-hidden">
      {/* Background grid */}
      <div className="fixed inset-0 bg-grid opacity-20 pointer-events-none" />

      {}
      <div className="md:hidden relative z-10 flex items-start justify-center px-5 py-10 min-h-screen">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-secondary-400 to-secondary-600 rounded-xl" />
            <span className="text-2xl font-bold gradient-text">VORTRIQ</span>
          </Link>

          {/* Tab toggle */}
          <div className="flex rounded-xl overflow-hidden border border-beige-200/10 mb-8">
            <button
              onClick={() => setIsSignIn(true)}
              className={`flex-1 py-3 text-sm font-semibold transition-all duration-300 ${isSignIn ? 'bg-secondary-500 text-beige-100' : 'text-beige-400 hover:text-beige-200'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsSignIn(false)}
              className={`flex-1 py-3 text-sm font-semibold transition-all duration-300 ${!isSignIn ? 'bg-secondary-500 text-beige-100' : 'text-beige-400 hover:text-beige-200'}`}
            >
              Register
            </button>
          </div>

          <div className="transition-all duration-500">
            {isSignIn
              ? <SignInForm onSwitch={() => setIsSignIn(false)} />
              : <SignUpForm onSwitch={() => setIsSignIn(true)} />
            }
          </div>
        </div>
      </div>

      {}
      <div className="hidden md:flex w-full h-screen relative overflow-hidden">

        {/* Left form slot */}
        <div
          className={`w-1/2 h-full flex items-center justify-center px-12 bg-primary-900 relative z-10 transition-all duration-700 ease-in-out
            ${isSignIn ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-8 pointer-events-none'}`}
        >
          <SignInForm onSwitch={() => setIsSignIn(false)} />
        </div>

        {/* Right form slot */}
        <div
          className={`absolute right-0 top-0 w-1/2 h-full flex items-center justify-center px-12 bg-primary-900 z-10 transition-all duration-700 ease-in-out
            ${!isSignIn ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8 pointer-events-none'}`}
        >
          <SignUpForm onSwitch={() => setIsSignIn(true)} />
        </div>

        {/* ──────────────────────────────────────────────────────── */}
        <div
          className={`absolute top-0 w-1/2 h-full z-20 shadow-2xl transition-all duration-700 ease-in-out
            ${isSignIn ? 'left-1/2' : 'left-0'}`}
        >
          <BrandPanel isSignIn={isSignIn} onSwitch={() => setIsSignIn(!isSignIn)} />
        </div>
      </div>
    </div>
  );
}
