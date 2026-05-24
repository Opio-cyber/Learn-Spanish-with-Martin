# Firebase Security Specification (Red Team Spec)

## 1. Data Invariants
- A user can only access, view, create, or update their own user document located exactly at `/users/{userId}`, where `{userId}` matches `request.auth.uid`.
- Read and write access by unauthenticated users or users with mismatched UIDs must be strictly blocked.
- The `email` stored must match the `request.auth.token.email`.
- Users must be verified with `request.auth.token.email_verified == true`.
- User operations must enforce correct JSON properties (no shadow fields, length bounds, type sanitization).

## 2. The Dirty Dozen Payloads (Spoofing & Privilege Attacks)
1. **Unauthenticated Read Attack**: Trying to read any user progress document without logging in.
2. **Unauthenticated Write Attack**: Trying to write any user progress document without logging in.
3. **Mismatched UID Write Attack**: Authenticated user `user_A` trying to write/update `/users/user_B`.
4. **Email Spoofing Attack**: Trying to write another user's email into they document.
5. **No Verification Account Bypass**: Trying to execute writes with an unverified email token (`request.auth.token.email_verified == false`).
6. **Shadow Field Injection**: Writing fields like `isAdmin: true` or custom roles not declared in `UserProgress`.
7. **Negative XP / Integer Poisoning**: Setting `xp: -1000` or `streak: -50`.
8. **Denial-of-Wallet Character Poisoning**: Writing random 1MB strings as chapter IDs or user IDs.
9. **State Regression Attack**: Overwriting already completed higher-level chapters with zero scores without validation.
10. **Timestamp Tampering**: Forging custom past timestamps for `lastActive` instead of utilizing request times or sanitized strings.
11. **Immutability Breach**: Attempting to alter structural identifiers once established.
12. **Blanket Collection Scrape**: Authenticated user sending a blanket query seeking a list of all students profiles.

## 3. Test Cases Spec (`firestore.rules.test.ts`)
```typescript
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';

// Mock tests for verification that all Dirty Dozen payloads return PERMISSION_DENIED
describe('Spanish Tutor Firebase Rules Security Audit', () => {
  it('protects against unauthenticated student profile operations', async () => {
    // Expect assertFails for unauthenticated reads and writes
  });

  it('prohibits mismatched UID writes (User A writing to User B)', async () => {
    // Expect assertFails when request.auth.uid !== userB_uid
  });

  it('mandates email-verified token attribute', async () => {
    // Expect assertFails when request.auth.token.email_verified is falsy/undefined
  });
});
```
