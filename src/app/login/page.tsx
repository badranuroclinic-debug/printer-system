'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Stethoscope, CheckCircle2 } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co'
      if (supabaseUrl === 'https://dummy.supabase.co') {
        router.push('/prescriptions/new')
        return
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        throw new Error('حدث خطأ أثناء تسجيل الدخول. يرجى التأكد من البريد الإلكتروني وكلمة المرور.')
      }

      router.push('/prescriptions/new')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const features = [
    'طباعة روشتات احترافية بضغطة واحدة',
    'قوالب قابلة للتخصيص لكل عيادة',
    'سجل شامل لجميع الروشتات',
  ]

  return (
    <div className="flex min-h-screen">
      {/* LEFT column — branding (hidden on mobile) */}
      <div className="hidden md:flex md:w-1/2 flex-col items-center justify-center bg-slate-50 border-l border-slate-200 px-12 py-16" dir="rtl">
        <div className="max-w-xs text-center space-y-6">
          <div className="flex justify-center">
            <Stethoscope className="w-20 h-20 text-slate-900" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-slate-900">نظام الروشتات</h1>
            <p className="text-slate-500 text-base">طباعة احترافية للروشتات الطبية</p>
          </div>
          <ul className="space-y-3 text-right">
            {features.map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* RIGHT column — login form */}
      <div className="flex w-full md:w-1/2 flex-col items-center justify-center bg-white px-6 py-16">
        <div className="w-full max-w-sm space-y-8" dir="rtl">
          {/* Mobile logo */}
          <div className="flex flex-col items-center gap-3 md:hidden">
            <Stethoscope className="w-10 h-10 text-slate-900" />
            <h1 className="text-2xl font-bold text-slate-900">نظام الروشتات</h1>
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-900">تسجيل الدخول</h2>
            <p className="text-sm text-slate-500">أدخل بياناتك للوصول إلى حسابك</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 font-medium">البريد الإلكتروني</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@clinic.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                dir="ltr"
                className="text-left h-11 rounded-xl border-slate-200 focus:border-slate-500 focus:ring-slate-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-700 font-medium">كلمة المرور</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                dir="ltr"
                className="text-left h-11 rounded-xl border-slate-200 focus:border-slate-500 focus:ring-slate-500"
              />
            </div>

            <button type="submit" disabled={isLoading} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-semibold transition-colors">
              {isLoading ? 'جاري تسجيل الدخول...' : 'دخول'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
