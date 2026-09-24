import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co'

  if (supabaseUrl === 'https://dummy.supabase.co') {
    return (
      <div className="flex h-screen overflow-hidden bg-slate-50 print:bg-white print:h-auto">
        <div className="flex-1 flex flex-col overflow-hidden print:overflow-visible">
          <header className="h-16 border-b bg-white flex items-center justify-between px-6 no-print" dir="rtl">
            <span className="font-semibold text-slate-900">نظام الروشتات</span>
            <div className="flex items-center gap-4">
              {/* Optional: Add logout button here later if needed in dummy mode */}
            </div>
          </header>
          <main className="flex-1 overflow-y-auto print:overflow-visible p-0">
            {children}
          </main>
        </div>
      </div>
    )
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch profile to get role and name
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 print:bg-white print:h-auto">
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden print:overflow-visible">
        {/* Header - Screen only */}
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 no-print" dir="rtl">
          <span className="font-semibold text-slate-900">نظام الروشتات</span>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-700">
              {profile?.full_name || user.email}
            </span>
            <form action="/auth/signout" method="post">
              <Button variant="ghost" size="icon" type="submit" title="تسجيل الخروج">
                <LogOut className="h-5 w-5 text-slate-500 hover:text-destructive" />
              </Button>
            </form>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto print:overflow-visible p-0">
          {children}
        </main>
      </div>
    </div>
  )
}
