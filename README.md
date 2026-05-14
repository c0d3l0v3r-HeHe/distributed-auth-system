# jp-backend

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.3.13. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

## Interfaces

- Interfaces are defined for repositories and services to keep implementations interchangeable and easier to maintain.
- IUserRepository: Handles user persistence (find/create/update user records).
- ICompanyRepository: Handles company account persistence (find/create/update company records).
- IResumeRepository: Manages resume lifecycle (create, fetch latest/by id, delete).
- IJobRepository: Manages job posting storage and job listing filters.
- IApplicationRepository: Manages job applications (create, read, update, delete).
- IRecruiterNoteRepository: Stores recruiter notes linked to applications/candidates.
- IAuditRepository: Writes and reads audit trail entries.
- IUserKeyRepository: Stores and retrieves user public keys.
- IMessageRepository: Stores and retrieves conversation messages.
- IOtpLogRepository: Tracks OTP token usage to prevent token replay.
- IPasswordHasher: Abstracts password hashing and hash verification.
- ITotpProvider: Generates and verifies TOTP secrets/tokens.
- IQrCodeProvider: Converts OTP setup content into QR data URLs.
- IJwtSigner: Signs payloads into JWT tokens.
- IFileCrypto: Encrypts/decrypts stored files with IV handling.
- IHashProvider: Provides SHA-256 hashing utility.
- IClock: Provides current time for time-based logic.
- ISlidingWindowStore: Stores and queries timestamps for sliding-window rate limiting.

## Errors

- Custom error types are used during development and testing to make failures easier to identify and debug.
- ValidationError: Raised when request/input data fails business validation checks.
- UnauthorizedError: Raised when authentication is missing or invalid.
- ForbiddenError: Raised when a user is authenticated but lacks permission.
- NotFoundError: Raised when a requested resource does not exist.

## Validation

- Validation uses Zod schemas defined in `contracts/zod_types.ts`.
- The project includes schema coverage for all core domain types (User, Company, Resume, Job, Application, RecruiterNote, Message, UserKey, AuditLog, and Role).
- `ValidationError` remains the domain-level error type for signaling validation failures in service flows.

## Types

- Role: Union type for access roles (`USER`, `COMPANY`, `ADMIN`).
- User: User account model (identity, credentials, role, 2FA fields).
- Company: Company account model (identity, credentials, 2FA fields).
- Resume: Stored encrypted resume metadata (owner, file path, IV, original name, timestamps).
- Job: Job posting model (content, location/remote flags, company ownership).
- Application: Job application model (user-job link, status, note/signature).
- RecruiterNote: Recruiter note attached to an application.
- Message: Encrypted message model for conversations.
- UserKey: Public key record tied to a user.
- AuditLog: Immutable audit record with hash-chain fields (`prevHash`, `hash`).

# TOTP 

- otplib is used for the generation of the TOTPs 
- In authenticator options the window was choosen to be 1 allowing the token to be used within 30 second window.



# Cryptographic File Save

- AES-256-CBC is used for encrypting the buffer. Symmetric encryption algorithm was used because the files are residing on the VM or the server itself and are not going to be travelling over the web, so MITM is out of picture.

### AES-256_CBC
- Data is split into 16-byte blocks. Before each block is encrypted, it’s XORed with the previous ciphertext block; the first block is XORed with a random IV (initialization vector).
In short : 
1. First block uses IV
2. Each next block depends on the previous encrypted block
3. Decryption reverses this chain with the same key + IV

- Encryption Key is Defined in the .env of the file ( Not uploaded to the Github )
