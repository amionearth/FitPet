import { describe, expect, it } from 'vitest';
import { displayNameSchema,emailSchema,passwordSchema } from './authValidation';

describe('account input validation',()=>{
  it('accepts valid emails and rejects malformed ones',()=>{expect(emailSchema.safeParse('fitpet@example.com').success).toBe(true);expect(emailSchema.safeParse('no-at-sign').success).toBe(false);});
  it('enforces password length and maximum',()=>{expect(passwordSchema.safeParse('long-enough-password').success).toBe(true);expect(passwordSchema.safeParse('short').success).toBe(false);expect(passwordSchema.safeParse('x'.repeat(129)).success).toBe(false);});
  it('limits display name length',()=>{expect(displayNameSchema.safeParse('FitPet').success).toBe(true);expect(displayNameSchema.safeParse('x'.repeat(41)).success).toBe(false);});
});
