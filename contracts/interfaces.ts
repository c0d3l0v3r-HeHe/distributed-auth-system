import type {
  Application,
  AuditLog,
  Company,
  Job,
  Message,
  RecruiterNote,
  Resume,
  User,
  UserKey,
} from './types'

// USer repository interface
export interface IUserRepository {
  // find user by email
  findByEmail(email: string): Promise<User | null>
  // find user by id
  findById(id: string): Promise<User | null>
  // create new user
  create(data: {
    email: string
    passwordHash: string
    name?: string
    role?: 'USER' | 'ADMIN'
    totpSecret?: string
    totpEnabled?: boolean
  }): Promise<User>
  // update user by id
  update(id: string, data: Partial<User>): Promise<User>
}

// Company repository interface
export interface ICompanyRepository {
  // find company by email
  findByEmail(email: string): Promise<Company | null>
  // find company by id
  findById(id: string): Promise<Company | null>
  // create new company
  create(data: {
    name: string
    email: string
    passwordHash: string
    totpSecret?: string
    totpEnabled?: boolean
  }): Promise<Company>
  // update company by id
  update(id: string, data: Partial<Company>): Promise<Company>
}

// Rresume repository interface
export interface IResumeRepository {
  create(data: Omit<Resume, 'id' | 'createdAt'>): Promise<Resume>
  findById(id: string): Promise<Resume | null>
  findLatestByUserId(userId: string): Promise<Resume | null>
  delete(id: string): Promise<void>
}

// Job repository interface
export interface IJobRepository {
  create(data: Omit<Job, 'id'>): Promise<Job>
  findById(id: string): Promise<Job | null>
  list(filters: {
    keyword?: string
    location?: string
    isRemote?: boolean
    type?: string
  }): Promise<Job[]>
}

// Application repository interface
export interface IApplicationRepository {
  create(data: Omit<Application, 'id' | 'status'> & { status?: string }): Promise<Application>
  findById(id: string): Promise<(Application & { job?: Job | null }) | null>
  listByUserId(userId: string): Promise<Application[]>
  update(id: string, data: Partial<Application>): Promise<Application>
  delete(id: string): Promise<void>
}

// Recruiter note repository interface
export interface IRecruiterNoteRepository {
  create(data: Omit<RecruiterNote, 'id'>): Promise<RecruiterNote>
}

// Audit log repository interface
export interface IAuditRepository {
  create(data: Omit<AuditLog, 'id' | 'createdAt'>): Promise<AuditLog>
  listAsc(): Promise<AuditLog[]>
  findLast(): Promise<AuditLog | null>
}


// User key repository interface
export interface IUserKeyRepository {
  upsert(userId: string, publicKey: string): Promise<UserKey>
  findLatestByUserId(userId: string): Promise<UserKey | null>
}

// Message repository interface
export interface IMessageRepository {
  create(data: Omit<Message, 'id'>): Promise<Message>
  findByConversationId(conversationId: string): Promise<Message[]>
}

// OTP log repository interface
export interface IOtpLogRepository {
  wasTokenUsed(subjectId: string, token: string): Promise<boolean>
  markTokenUsed(subjectId: string, token: string): Promise<void>
}


// Service interfaces
export interface IPasswordHasher {
  hash(input: string): Promise<string>
  verify(input: string, hash: string): Promise<boolean>
}


// TOTP provider interface
export interface ITotpProvider {
  generateSecret(subject: string): { secret: string; otpauth: string }
  verify(token: string, secret: string): boolean
}

// QR code provider interface
export interface IQrCodeProvider {
  toDataURL(content: string): Promise<string>
}

// JWT signer interface
export interface IJwtSigner {
  sign(payload: Record<string, unknown>): Promise<string>
}

// File crypto interface
export interface IFileCrypto {
  encryptFile(buffer: Buffer, originalName: string): { filepath: string; iv: string }
  decryptFile(filePath: string, ivHex: string): Buffer
}

// Hash provider interface
export interface IHashProvider {
  sha256(input: string): string
}

// Clock interface for time-based operations (e.g., rate limiting)
export interface IClock {
  now(): number
}

// Sliding window store interface for rate limiting
export interface ISlidingWindowStore {
  prune(key: string, beforeTs: number): Promise<void>
  countSince(key: string, sinceTs: number): Promise<number>
  add(key: string, timestamp: number): Promise<void>
}
