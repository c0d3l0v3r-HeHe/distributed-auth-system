import * as z from 'zod'

export const RoleSchema = z.enum(['USER', 'COMPANY', 'ADMIN'])

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  passwordHash: z.string(),
  name: z.string().nullable().optional(),
  role: RoleSchema,
  totpSecret: z.string().nullable().optional(),
  totpEnabled: z.boolean(),
})

export const CompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  passwordHash: z.string(),
  totpSecret: z.string().nullable().optional(),
  totpEnabled: z.boolean(),
})

export const ResumeSchema = z.object({
  id: z.string(),
  userId: z.string(),
  encryptedFilePath: z.string(),
  iv: z.string(),
  originalName: z.string(),
  createdAt: z.date(),
})

export const JobSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  location: z.string().nullable().optional(),
  isRemote: z.boolean(),
  jobType: z.string(),
  tags: z.string().nullable().optional(),
  companyId: z.string(),
})

export const ApplicationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  jobId: z.string(),
  status: z.string(),
  coverNote: z.string().nullable().optional(),
  signature: z.string().nullable().optional(),
})

export const RecruiterNoteSchema = z.object({
  id: z.string(),
  note: z.string(),
  applicationId: z.string(),
  authorId: z.string(),
})

export const MessageSchema = z.object({
  id: z.string(),
  senderId: z.string().nullable(),
  companyId: z.string().nullable(),
  conversationId: z.string(),
  encryptedText: z.string(),
  iv: z.string(),
  encryptedKey: z.string(),
})

export const UserKeySchema = z.object({
  id: z.string(),
  userId: z.string(),
  publicKey: z.string(),
})

export const AuditLogSchema = z.object({
  id: z.string(),
  action: z.string(),
  userId: z.string().nullable(),
  metadata: z.string(),
  prevHash: z.string(),
  hash: z.string(),
  createdAt: z.date(),
})
