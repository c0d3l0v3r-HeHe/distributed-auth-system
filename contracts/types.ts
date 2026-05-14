export type Role = 'USER' | 'COMPANY' | 'ADMIN'

// interface defs for user
export interface User {
  id: string
  email: string
  passwordHash: string
  name?: string | null
  role: Role
  totpSecret?: string | null
  totpEnabled: boolean
}

// interface defs for company
export interface Company {
  id: string
  name: string
  email: string
  passwordHash: string
  totpSecret?: string | null
  totpEnabled: boolean
}

// interface defs for audit log
export interface Resume {
  id: string
  userId: string
  encryptedFilePath: string
  iv: string
  originalName: string
  createdAt: Date
}

// interface defs for job
export interface Job {
  id: string
  title: string
  description: string
  location?: string | null
  isRemote: boolean
  jobType: string
  tags?: string | null
  companyId: string
}

// interface defs for application
export interface Application {
  id: string
  userId: string
  jobId: string
  status: string
  coverNote?: string | null
  signature?: string | null
}

// interface defs for recruiter note
export interface RecruiterNote {
  id: string
  note: string
  applicationId: string
  authorId: string
}

// interface defs for message
export interface Message {
  id: string
  senderId: string | null
  companyId: string | null
  conversationId: string
  encryptedText: string
  iv: string
  encryptedKey: string
}

// interface defs for conversation
export interface UserKey {
  id: string
  userId: string
  publicKey: string
}

// interface defs for conversation
export interface AuditLog {
  id: string
  action: string
  userId: string | null
  metadata: string
  prevHash: string
  hash: string
  createdAt: Date
}
