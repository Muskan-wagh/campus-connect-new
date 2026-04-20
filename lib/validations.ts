import { z } from 'zod/v4'

export const signInSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const signUpSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['student', 'lead']),
  department: z.string().min(1, 'Department is required'),
  yearOfStudy: z.string().min(1, 'Year of study is required'),
})

export const createClubSchema = z.object({
  name: z.string().min(2, 'Club name must be at least 2 characters').max(100, 'Club name must be under 100 characters'),
  category: z.string().min(1, 'Please select a category'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000, 'Description must be under 2000 characters'),
  imageUrl: z.string().url('Please enter a valid URL').or(z.literal('')).optional(),
})

export const updateClubSchema = createClubSchema.extend({
  isActive: z.boolean().optional(),
})

export const createEventSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(200, 'Title must be under 200 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(5000, 'Description must be under 5000 characters').optional().or(z.literal('')),
  location: z.string().min(1, 'Location is required').max(200, 'Location must be under 200 characters').optional().or(z.literal('')),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional().or(z.literal('')),
  maxAttendees: z.string().optional().or(z.literal('')),
  imageUrl: z.string().url('Please enter a valid URL').or(z.literal('')).optional(),
  isPublished: z.boolean().optional(),
})

export const updateProfileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  bio: z.string().max(500, 'Bio must be under 500 characters').optional().or(z.literal('')),
  department: z.string().optional().or(z.literal('')),
  yearOfStudy: z.string().optional().or(z.literal('')),
  avatarUrl: z.string().url().optional().or(z.literal('')),
})

export const createAnnouncementSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(200, 'Title must be under 200 characters'),
  content: z.string().min(5, 'Content must be at least 5 characters').max(5000, 'Content must be under 5000 characters'),
  clubId: z.string().optional().or(z.literal('')),
  isGlobal: z.boolean().optional(),
})

export type SignInValues = z.infer<typeof signInSchema>
export type SignUpValues = z.infer<typeof signUpSchema>
export type CreateClubValues = z.infer<typeof createClubSchema>
export type UpdateClubValues = z.infer<typeof updateClubSchema>
export type CreateEventValues = z.infer<typeof createEventSchema>
export type UpdateProfileValues = z.infer<typeof updateProfileSchema>
export type CreateAnnouncementValues = z.infer<typeof createAnnouncementSchema>