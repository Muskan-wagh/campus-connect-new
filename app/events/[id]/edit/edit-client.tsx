'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createEventSchema, type CreateEventValues } from '@/lib/validations'
import { updateEvent } from '@/app/actions'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import { ImageUpload } from '@/components/ui/image-upload'
import { DateTimePicker } from '@/components/ui/date-time-picker'
import { ArrowLeft, Loader2, Calendar } from 'lucide-react'
import { toast } from 'sonner'

interface EventEditFormProps {
  event: {
    id: string
    club_id: string
    title: string
    description: string | null
    location: string | null
    start_date: string
    end_date: string | null
    max_attendees: number | null
    image_url: string | null
    is_published: boolean
  }
}

export function EventEditForm({ event }: EventEditFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [imageUrl, setImageUrl] = useState(event.image_url || '')
  const [isPublished, setIsPublished] = useState(event.is_published)
  const [startDate, setStartDate] = useState(event.start_date)
  const [endDate, setEndDate] = useState(event.end_date || '')
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateEventValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: event.title,
      description: event.description || '',
      location: event.location || '',
      maxAttendees: event.max_attendees?.toString() || '',
    },
  })

  const onSubmit = async (data: CreateEventValues) => {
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
      formData.append('isPublished', String(isPublished))

      const result = await updateEvent(event.id, formData)

      if (result?.error) {
        setError(result.error)
      } else {
        toast.success('Event updated successfully')
        router.push(`/events/${event.id}`)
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
          href={`/events/${event.id}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to event
        </Link>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle>Edit Event</CardTitle>
                <CardDescription>Update event details</CardDescription>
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
                  placeholder="e.g., Annual Hackathon 2024"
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
                  placeholder="Describe your event, agenda, and what participants can expect..."
                  rows={5}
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
                  placeholder="e.g., Room 201, Engineering Building"
                  disabled={isLoading}
                  {...register('location')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxAttendees">Max Attendees</Label>
                <Input
                  id="maxAttendees"
                  type="number"
                  placeholder="Leave empty for unlimited"
                  disabled={isLoading}
                  {...register('maxAttendees')}
                />
                <p className="text-xs text-muted-foreground">
                  Leave empty for unlimited capacity
                </p>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="isPublished">Published</Label>
                  <p className="text-sm text-muted-foreground">
                    Unpublished events won&apos;t appear in listings
                  </p>
                </div>
                <Switch
                  checked={isPublished}
                  onCheckedChange={setIsPublished}
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Link href={`/events/${event.id}`} className="flex-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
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