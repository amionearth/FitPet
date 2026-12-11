import { describe, expect, it } from 'vitest';
import { displayNameSchema, emailSchema, passwordSchema } from './authValidation';

describe('account input validation', () => {
  it('accepts a valid email and rejects malformed or oversized addresses', () => {
    expect(emailSchema.safeParse('trainer@example.com').success).toBe(true);
    expect(emailSchema.safeParse('not-an-email').success).toBe(false);
    expect(emailSchema.safeParse('x'.repeat(250) + '@example.com').success).toBe(false);
  });

  it('requires an eight to 128 character password', () => {
    expect(passwordSchema.safeParse('strong-password').success).toBe(true);
    expect(passwordSchema.safeParse('short').success).toBe(false);
    expect(passwordSchema.safeParse('x'.repeat(129)).success).toBe(false);
  });

  it('trims and limits display names', () => {
    expect(displayNameSchema.parse('  FitPet  ')).toBe('FitPet');
    expect(displayNameSchema.safeParse('   ').success).toBe(false);
    expect(displayNameSchema.safeParse('x'.repeat(41)).success).toBe(false);
  });
});
