'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createAnnouncementSchema, type CreateAnnouncementValues } from '@/lib/validations'
import { createAnnouncement } from '@/app/actions'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import { ArrowLeft, Loader2, Megaphone } from 'lucide-react'
import { toast } from 'sonner'

interface AnnouncementCreatePageProps {
  clubId: string
  clubName: string
}

export function AnnouncementCreateForm({ clubId, clubName }: AnnouncementCreatePageProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isGlobal, setIsGlobal] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateAnnouncementValues>({
    resolver: zodResolver(createAnnouncementSchema),
    defaultValues: {
      title: '',
      content: '',
      clubId,
      isGlobal: false,
    },
  })

  const onSubmit = async (data: CreateAnnouncementValues) => {
    setIsLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('title', data.title)
      formData.append('content', data.content)
      formData.append('clubId', isGlobal ? '' : clubId)
      formData.append('isGlobal', String(isGlobal))

      const result = await createAnnouncement(formData)

      if (result?.error) {
        setError(result.error)
      } else {
        toast.success('Announcement created successfully')
        router.push(`/clubs/${clubId}`)
        router.refresh()
      }
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Link
          href={`/clubs/${clubId}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {clubName}
        </Link>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Megaphone className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle>Create Announcement</CardTitle>
                <CardDescription>
                  Share news with {isGlobal ? 'everyone on campus' : `members of ${clubName}`}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Important Update!"
                  disabled={isLoading}
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-sm text-destructive">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Content *</Label>
                <Textarea
                  id="content"
                  placeholder="Write your announcement here..."
                  rows={6}
                  disabled={isLoading}
                  {...register('content')}
                />
                {errors.content && (
                  <p className="text-sm text-destructive">{errors.content.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label>Global Announcement</Label>
                  <p className="text-sm text-muted-foreground">
                    Visible to all users, not just club members
                  </p>
                </div>
                <Switch
                  checked={isGlobal}
                  onCheckedChange={setIsGlobal}
                />
              </div>

              <input type="hidden" {...register('clubId')} value={clubId} />

              <div className="flex gap-4 pt-4">
                <Link href={`/clubs/${clubId}`} className="flex-1">
                  <Button type="button" variant="outline" className="w-full" disabled={isLoading}>
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" className="flex-1" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Announcement'
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}