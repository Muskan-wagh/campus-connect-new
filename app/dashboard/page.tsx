import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Get user role and redirect accordingly
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (!profile) {
    redirect('/login')
  }

  // Redirect based on role
  switch (profile.role) {
    case 'admin':
      redirect('/admin')
    case 'lead':
      redirect('/lead')
    case 'student':
    default:
      redirect('/student')
  }
}
