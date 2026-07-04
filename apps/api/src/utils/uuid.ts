import { randomUUID } from 'crypto';
import { ValidationError } from './errors.js';

/** RFC 4122 UUID v4 pattern */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * UUID helper that centralises all UUID operations.
 *
 * Avoids scattering randomUUID() calls throughout the codebase and makes
 * tests easier to write by providing a single point to mock.
 */
export class UUID {
  /**
   * Generates a new UUID v4.
   */
  public static generate(): string {
    return randomUUID();
  }

  /**
   * Returns true if the given string is a valid UUID v4.
   */
  public static validate(id: string): boolean {
    return UUID_REGEX.test(id);
  }

  /**
   * Returns a lower-cased, validated UUID string.
   * Throws ValidationError if the string is not a valid UUID.
   */
  public static parse(id: string): string {
    if (!UUID.validate(id)) {
      throw new ValidationError(`Invalid UUID format: "${id}"`);
    }
    return id.toLowerCase();
  }
}
