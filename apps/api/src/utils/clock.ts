/**
 * Clock abstraction for testable, injectable time management.
 *
 * Avoids scattering `new Date()` calls throughout the codebase.
 * In tests, a MockClock can be injected to control time deterministically.
 */
export class Clock {
  /** Returns the current local time as a Date object. */
  public now(): Date {
    return new Date();
  }

  /** Returns the current UTC time as a Date object. */
  public utcNow(): Date {
    const n = new Date();
    return new Date(
      Date.UTC(
        n.getUTCFullYear(),
        n.getUTCMonth(),
        n.getUTCDate(),
        n.getUTCHours(),
        n.getUTCMinutes(),
        n.getUTCSeconds(),
        n.getUTCMilliseconds(),
      ),
    );
  }

  /** Adds a number of milliseconds to a date. */
  public addMilliseconds(date: Date, ms: number): Date {
    return new Date(date.getTime() + ms);
  }

  /** Adds a number of seconds to a date. */
  public addSeconds(date: Date, seconds: number): Date {
    return this.addMilliseconds(date, seconds * 1_000);
  }

  /** Adds a number of minutes to a date. */
  public addMinutes(date: Date, minutes: number): Date {
    return this.addMilliseconds(date, minutes * 60 * 1_000);
  }

  /** Adds a number of hours to a date. */
  public addHours(date: Date, hours: number): Date {
    return this.addMilliseconds(date, hours * 60 * 60 * 1_000);
  }

  /** Adds a number of days to a date. */
  public addDays(date: Date, days: number): Date {
    return this.addMilliseconds(date, days * 24 * 60 * 60 * 1_000);
  }
}
