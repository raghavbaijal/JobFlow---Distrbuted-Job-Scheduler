import bcrypt from 'bcrypt';
import { ValidationError } from '../utils/errors.js';

// ─── Structured Validation Types ──────────────────────────────────────────

export interface PasswordPolicyViolation {
  rule: string;
  message: string;
}

export interface PasswordStrengthResult {
  valid: boolean;
  violations: PasswordPolicyViolation[];
}

// ─── Password Policy Rules ─────────────────────────────────────────────────

const POLICY_RULES: Array<{
  rule: string;
  message: string;
  test: (p: string) => boolean;
}> = [
  {
    rule: 'MIN_LENGTH',
    message: 'Must be at least 8 characters long',
    test: (p) => p.length >= 8,
  },
  {
    rule: 'UPPERCASE',
    message: 'Must contain at least one uppercase letter (A-Z)',
    test: (p) => /[A-Z]/.test(p),
  },
  {
    rule: 'LOWERCASE',
    message: 'Must contain at least one lowercase letter (a-z)',
    test: (p) => /[a-z]/.test(p),
  },
  {
    rule: 'NUMBER',
    message: 'Must contain at least one number (0-9)',
    test: (p) => /[0-9]/.test(p),
  },
  {
    rule: 'SPECIAL_CHAR',
    message: 'Must contain at least one special character (!@#$%^&* etc.)',
    test: (p) => /[^a-zA-Z0-9]/.test(p),
  },
];

// ─── Service ───────────────────────────────────────────────────────────────

export class PasswordService {
  /**
   * BCrypt cost factor.
   * 12 rounds ≈ 250ms on modern hardware — sufficient resistance to
   * brute force while keeping login latency acceptable.
   */
  private readonly saltRounds = 12;

  /**
   * Hashes a plain-text password.
   *
   * Validates strength first so weak passwords are rejected at the
   * service boundary before touching the database.
   *
   * NEVER log the password argument.
   */
  public async hash(password: string): Promise<string> {
    this.assertStrength(password);
    return bcrypt.hash(password, this.saltRounds);
  }

  /**
   * Compares a plain-text password against a stored BCrypt hash.
   *
   * BCrypt.compare is inherently timing-safe — it always runs the full
   * comparison regardless of where the mismatch occurs.
   *
   * NEVER log either argument.
   */
  public async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Returns a structured result describing which password policy rules
   * the given password violates.
   *
   * Use this for form-level validation feedback where structured errors
   * are more useful than a single thrown exception.
   */
  public validatePasswordStrength(password: string): PasswordStrengthResult {
    const violations: PasswordPolicyViolation[] = POLICY_RULES.filter((r) => !r.test(password)).map((r) => ({
      rule: r.rule,
      message: r.message,
    }));

    return { valid: violations.length === 0, violations };
  }

  /**
   * Throws a ValidationError if the password fails any policy rule.
   *
   * Intended for use inside hash() and anywhere a hard stop is required
   * rather than structured feedback.
   */
  public assertStrength(password: string): void {
    const result = this.validatePasswordStrength(password);
    if (!result.valid) {
      const messages = result.violations.map((v) => v.message).join('. ');
      throw new ValidationError(`Password does not meet security requirements. ${messages}`);
    }
  }
}
