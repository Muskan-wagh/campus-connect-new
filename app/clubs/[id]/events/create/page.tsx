'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createEventSchema, type CreateEventValues } from '@/lib/validations'
import { createEvent } from '@/app/actions'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { ImageUpload } from '@/components/ui/image-upload'
import { DateTimePicker } from '@/components/ui/date-time-picker'
import { ArrowLeft, Loader2, Calendar } from 'lucide-react'
import { toast } from 'sonner'

interface CreateEventPageProps {
  params: Promise<{ id: string }>
}

export default function CreateEventPage({ params }: CreateEventPageProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [clubId, setClubId] = useState('')

  useState(() => {
    params.then((p) => setClubId(p.id))
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateEventValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: '',
      description: '',
      location: '',
      maxAttendees: '',
    },
  })

  const onSubmit = async (data: CreateEventValues) => {
    if (!clubId) return
    setIsLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('title', data.title)
      formData.append('description', data.description || '')
      formData.append('location', data.location || '')
      formData.append('startDate', startDate)
      formData.append('endDate', endDate)
      formData.append('maxAttendees', data.maxAttendees || '')
      formData.append('imageUrl', imageUrl)

      const result = await createEvent(clubId, formData)

      if (result?.error) {
        setError(result.error)
        setIsLoading(false)
      } else {
        toast.success('Event created successfully')
        router.push(`/clubs/${clubId}`)
      }
    } catch {
      setError('An unexpected error occurred')
      setIsLoading(false)
    }
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Link
          href={clubId ? `/clubs/${clubId}` : '/clubs'}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to club
        </Link>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle>Create New Event</CardTitle>
                <CardDescription>Organize an event for your club members</CardDescription>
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
                <Label htmlFor="title">Event Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Workshop on Web Development"
                  disabled={isLoading}
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-sm text-destructive">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what this event is about, what attendees will learn, and any requirements..."
                  rows={4}
                  disabled={isLoading}
                  {...register('description')}
                />
              </div>

              <div className="space-y-2">
                <Label>Event Image</Label>
                <ImageUpload
                  value={imageUrl}
                  onChange={(url) => setImageUrl(url)}
                  onRemove={() => setImageUrl('')}
                  aspectRatio="16:9"
                  bucket="event-images"
                />
              </div>

              <div className="space-y-4">
                <Label>Start Date & Time *</Label>
                <DateTimePicker
                  value={startDate}
                  onChange={setStartDate}
                  label="Start date"
                />
              </div>

              <div className="space-y-4">
                <Label>End Date & Time</Label>
                <DateTimePicker
                  value={endDate}
                  onChange={setEndDate}
                  label="End date"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="e.g., Tech Building, Room 301"
                  disabled={isLoading}
                  {...register('location')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxAttendees">Maximum Attendees</Label>
                <Input
                  id="maxAttendees"
                  type="number"
                  min="1"
                  placeholder="Leave empty for unlimited"
                  disabled={isLoading}
                  {...register('maxAttendees')}
                />
                <p className="text-xs text-muted-foreground">
                  Leave empty for unlimited capacity
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <Link href={clubId ? `/clubs/${clubId}` : '/clubs'} className="flex-1">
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
                    'Create Event'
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