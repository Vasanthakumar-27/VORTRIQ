'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { passwordApi } from '@/lib/api';
import { KeyRound, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';

const schema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: 'Passwords do not match',
    path: ['confirm'],
  });
type FormData = z.infer<typeof schema>;

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    if (!token) {
      setError('Missing reset token. Please use the link from your email.');
      return;
    }
    setError(null);
    try {
      await passwordApi.resetPassword(token, data.password);
      setDone(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Reset failed. The link may be expired.');
    }
  };

  if (!token) {
    return (
      <div className="card-glow text-center py-10">
        <p className="text-red-400 mb-4">Invalid or missing reset token.</p>
        <Link href="/forgot-password" className="btn-primary">Request a new link</Link>
      </div>
    );
  }

  return (
    <div className="card-glow">
      {done ? (
        <div className="text-center py-6">
          <CheckCircle2 size={48} className="text-green-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-beige-100 mb-2">Password reset!</h1>
          <p className="text-beige-400 text-sm">Redirecting you to sign in…</p>
        </div>
      ) : (
        <>
          <div className="w-12 h-12 rounded-2xl bg-accent-400/20 border border-accent-400/30 flex items-center justify-center mb-6">
            <KeyRound className="text-accent-400" size={24} />
          </div>
          <h1 className="text-2xl font-bold text-beige-100 mb-2">Set new password</h1>
          <p className="text-beige-400 text-sm mb-8">Choose a strong password for your account.</p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 text-sm text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-beige-200 mb-2">New password</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPw ? 'text' : 'password'}
                  className="input-field pr-12"
                  placeholder="Min. 8 characters"
                  disabled={isSubmitting}
                />
                <button type="button" onClick={() => setShowPw((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-beige-400 hover:text-beige-200 transition-colors">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="mt-2 text-xs text-red-400">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-beige-200 mb-2">Confirm password</label>
              <input
                {...register('confirm')}
                type={showPw ? 'text' : 'password'}
                className="input-field"
                placeholder="Repeat password"
                disabled={isSubmitting}
              />
              {errors.confirm && <p className="mt-2 text-xs text-red-400">{errors.confirm.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3"
            >
              {isSubmitting ? <><VortLoader size="sm" /> Resetting…</> : 'Reset password'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-dark-950 bg-grid flex items-center justify-center px-4">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-primary w-96 h-96 -top-48 -left-48 opacity-20 animate-pulse-glow" />
        <div className="orb-secondary w-80 h-80 bottom-0 right-1/4 opacity-20 animate-pulse-glow animation-delay-300" />
      </div>

      <div className="relative w-full max-w-sm">
        <Link href="/login" className="inline-flex items-center gap-2 text-beige-400 hover:text-beige-200 text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to sign in
        </Link>
        <Suspense fallback={<div className="card-glow flex justify-center py-10"><VortLoader size="md" /></div>}>
          <ResetForm />
        </Suspense>
      </div>
    </div>
  );
}
