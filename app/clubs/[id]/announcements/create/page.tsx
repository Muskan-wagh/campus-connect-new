import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AnnouncementCreateForm } from './create-client'

export default async function AnnouncementCreatePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: club } = await supabase
    .from('clubs')
    .select('id, name')
    .eq('id', id)
    .single()

  if (!club) notFound()

  const { data: membership } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .single()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAuthorized = profile?.role === 'admin' ||
    membership?.role === 'lead' || membership?.role === 'admin'

  if (!isAuthorized) redirect('/')

  return <AnnouncementCreateForm clubId={club.id} clubName={club.name} />
}