'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, Mail, MailCheck } from 'lucide-react';
import { signIn, signUp } from '@/lib/actions/account';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';

const signInSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

const signUpSchema = z
  .object({
    email: z.string().trim().email('Format email tidak valid'),
    password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Konfirmasi kata sandi tidak sama',
    path: ['confirmPassword'],
  });

type FormValues = { email: string; password: string; confirmPassword?: string };

interface AuthFormProps {
  mode: 'masuk' | 'daftar';
  /** Path tujuan setelah berhasil (sudah divalidasi di server) */
  next: string;
  notice?: { variant: 'success' | 'error' | 'info'; message: string } | null;
}

export function AuthForm({ mode, next, notice }: AuthFormProps) {
  const isSignUp = mode === 'daftar';
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(isSignUp ? signUpSchema : signInSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: FormValues) => {
    setError(null);

    try {
      let destination = next;

      if (isSignUp) {
        const result = await signUp({ email: values.email, password: values.password, next });
        if (!result.success) {
          setError(result.error);
          return;
        }
        if (result.data.needsConfirmation) {
          setConfirmationSentTo(values.email.trim());
          return;
        }
      } else {
        const result = await signIn({ email: values.email, password: values.password });
        if (!result.success) {
          setError(result.error);
          return;
        }
        // Admin yang masuk dari beranda langsung dibawa ke Panel Admin
        if (result.data.isAdmin && next === '/') destination = '/admin';
      }

      // Muat ulang penuh (disengaja) agar header & sesi login langsung terbaru
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(destination);
      // Biarkan tombol tetap "Memproses..." sampai halaman berpindah
      await new Promise(() => {});
    } catch (err) {
      console.error('Auth error:', err);
      setError('Gagal terhubung ke server. Periksa koneksi internet lalu coba lagi.');
    }
  };

  const nextQuery = next !== '/' ? `?next=${encodeURIComponent(next)}` : '';

  if (confirmationSentTo) {
    return (
      <Card className="w-full max-w-md text-center">
        <MailCheck className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-white">Cek email Anda</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Kami mengirim tautan konfirmasi ke <strong className="text-zinc-900 dark:text-white">{confirmationSentTo}</strong>.
          Klik tautan tersebut untuk mengaktifkan akun.
        </p>
        <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
          Tidak ada di kotak masuk? Periksa folder <em>Spam</em> atau <em>Promosi</em>.
        </p>
        <Link href={`/masuk${nextQuery}`} className="mt-6 inline-block text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline">
          Sudah konfirmasi? Masuk di sini
        </Link>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
          {isSignUp ? 'Buat Akun' : 'Masuk'}
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {isSignUp
            ? 'Daftar gratis untuk mendapat notifikasi produk baru dan pengumuman.'
            : 'Masuk untuk melihat notifikasi Anda. Admin juga bisa masuk di sini.'}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {notice && !error && <Alert variant={notice.variant}>{notice.message}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" aria-hidden="true" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              className="pl-10"
              {...register('email')}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? 'email-error' : undefined}
              disabled={isSubmitting}
            />
          </div>
          {errors.email && (
            <p id="email-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Kata Sandi
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" aria-hidden="true" />
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              placeholder={isSignUp ? 'Minimal 8 karakter' : '••••••••'}
              className="pl-10 pr-10"
              {...register('password')}
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={errors.password ? 'password-error' : undefined}
              disabled={isSubmitting}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
              {errors.password.message}
            </p>
          )}
        </div>

        {isSignUp && (
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Ulangi Kata Sandi
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" aria-hidden="true" />
              <Input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Ketik ulang kata sandi"
                className="pl-10"
                {...register('confirmPassword')}
                aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                aria-describedby={errors.confirmPassword ? 'confirm-error' : undefined}
                disabled={isSubmitting}
              />
            </div>
            {errors.confirmPassword && (
              <p id="confirm-error" className="mt-1.5 text-sm text-red-600 dark:text-red-400" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          {isSubmitting ? 'Memproses...' : isSignUp ? 'Daftar' : 'Masuk'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
        {isSignUp ? 'Sudah punya akun? ' : 'Belum punya akun? '}
        <Link
          href={`${isSignUp ? '/masuk' : '/daftar'}${nextQuery}`}
          className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          {isSignUp ? 'Masuk' : 'Daftar gratis'}
        </Link>
      </p>
    </Card>
  );
}
