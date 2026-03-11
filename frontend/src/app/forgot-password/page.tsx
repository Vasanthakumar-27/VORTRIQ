'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { passwordApi } from '@/lib/api';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { VortLoader } from '@/components/VortLoader';

const schema = z.object({
  email: z.string().email('Please enter a valid email'),
});
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setError(null);
    try {
      const res = await passwordApi.forgotPassword(data.email);
      setSent(true);
      // In dev mode the API returns the token directly so users can test
      if (res?.reset_token) setDevToken(res.reset_token);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.');
    }
  };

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

        <div className="card-glow">
          {sent ? (
            <div className="text-center py-6">
              <CheckCircle2 size={48} className="text-green-400 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-beige-100 mb-2">Email sent!</h1>
              <p className="text-beige-400 text-sm mb-6">
                If an account with that email exists, you&apos;ll receive a reset link shortly.
              </p>
              {devToken && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-4 text-left">
                  <p className="text-yellow-400 text-xs font-semibold mb-1">DEV MODE — Reset Token:</p>
                  <code className="text-yellow-300 text-xs break-all">{devToken}</code>
                  <Link
                    href={`/reset-password?token=${devToken}`}
                    className="mt-2 block text-primary-400 hover:text-primary-300 text-xs underline"
                  >
                    Click here to reset now →
                  </Link>
                </div>
              )}
              <Link href="/login" className="btn-primary inline-flex items-center gap-2">
                Return to sign in
              </Link>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-primary-500/20 border border-primary-500/30 flex items-center justify-center mb-6">
                <Mail className="text-primary-400" size={24} />
              </div>
              <h1 className="text-2xl font-bold text-beige-100 mb-2">Forgot password?</h1>
              <p className="text-beige-400 text-sm mb-8">
                Enter your email and we&apos;ll send you a link to reset your password.
              </p>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mb-6 text-sm text-red-400">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-beige-200 mb-2">Email address</label>
                  <input
                    {...register('email')}
                    type="email"
                    className="input-field"
                    placeholder="you@example.com"
                    disabled={isSubmitting}
                  />
                  {errors.email && <p className="mt-2 text-xs text-red-400">{errors.email.message}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-3"
                >
                  {isSubmitting ? <><VortLoader size="sm" /> Sending...</> : 'Send reset link'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
