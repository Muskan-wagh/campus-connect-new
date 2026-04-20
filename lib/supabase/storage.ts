import { createClient } from '@/lib/supabase/client'

export type StorageBucket = 'club-images' | 'event-images' | 'avatars'

const BUCKET_PATHS: Record<StorageBucket, string> = {
  'club-images': 'clubs',
  'event-images': 'events',
  'avatars': 'avatars',
}

function getPublicUrl(bucket: StorageBucket, path: string): string {
  const supabase = createClient()
  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(path)
  return data.publicUrl
}

export async function uploadImage(
  bucket: StorageBucket,
  file: File,
  folder?: string
): Promise<{ url: string; error: string | null }> {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { url: '', error: 'Not authenticated' }
  }

  const ext = file.name.split('.').pop() || 'jpg'
  const timestamp = Date.now()
  const basePath = BUCKET_PATHS[bucket]
  const filePath = folder
    ? `${basePath}/${folder}/${user.id}-${timestamp}.${ext}`
    : `${basePath}/${user.id}-${timestamp}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    return { url: '', error: uploadError.message }
  }

  const url = getPublicUrl(bucket, filePath)
  return { url, error: null }
}

export async function deleteImage(
  bucket: StorageBucket,
  path: string
): Promise<{ error: string | null }> {
  const supabase = createClient()

  const url = new URL(path)
  const filePath = decodeURIComponent(url.pathname.split('/object/public/')[1] || '')
    .replace(`${bucket}/`, '')

  if (!filePath) {
    return { error: 'Invalid path' }
  }

  const { error } = await supabase.storage
    .from(bucket)
    .remove([filePath])

  return { error: error?.message || null }
}

export async function uploadAvatar(
  file: File
): Promise<{ url: string; error: string | null }> {
  return uploadImage('avatars', file)
}

export async function uploadClubImage(
  file: File,
  clubId?: string
): Promise<{ url: string; error: string | null }> {
  return uploadImage('club-images', file, clubId)
}

export async function uploadEventImage(
  file: File,
  eventId?: string
): Promise<{ url: string; error: string | null }> {
  return uploadImage('event-images', file, eventId)
}