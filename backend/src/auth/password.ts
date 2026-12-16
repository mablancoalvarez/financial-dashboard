import { hash, verify } from '@node-rs/argon2';

// Argon2id is the current recommendation for password hashing (OWASP).
// It is deliberately slow and memory-hungry, so guessing passwords by brute force is expensive.
// The salt is generated automatically and stored inside the resulting string.

export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  return verify(passwordHash, password);
}
