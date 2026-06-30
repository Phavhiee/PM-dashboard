// src/app/(auth)/login/page.tsx
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LayoutDashboard } from 'lucide-react'
import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = {
  title: 'Sign In',
}

export default function LoginPage() {
  return (
    <div className="bg-slate-900/80 backdrop-blur-sm border border-slate-700/50 rounded-2xl shadow-2xl p-8">
      {/* Logo + headline */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600 mb-4">
          <LayoutDashboard className="h-6 w-6 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">PM Command Center</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Sign in to your workspace
        </p>
      </div>

      {/* Wrap in Suspense because LoginForm calls useSearchParams() */}
      <Suspense fallback={<div className="h-64 animate-pulse bg-slate-800/50 rounded-lg" />}>
        <LoginForm />
      </Suspense>

      <p className="mt-6 text-center text-xs text-slate-500">
        Don&apos;t have an account?{' '}
        <span className="text-slate-400">Contact your admin to get access.</span>
      </p>
    </div>
  )
}
