import { z } from "zod";

export const SignUpSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128),
});

export type SignUpSchema = z.infer<typeof SignUpSchema>;


export const LoginSchema = z.object({
    email: z.email(),
    password: z.string().min(8).max(128),
});

export type LoginSchema = z.infer<typeof LoginSchema>;


// Internal shape — represents a stored user record, not a request body
export const UserSchema = z.object({
    name: z.string(),
    email: z.email(),
    hashedPassword: z.string(),
});

export type UserSchema = z.infer<typeof UserSchema>;