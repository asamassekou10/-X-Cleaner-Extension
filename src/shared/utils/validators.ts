/**
 * Validation utilities
 */

/**
 * Validate that a value is a number within a range
 */
export function validateNumber(
  value: unknown,
  min: number,
  max: number,
  defaultValue: number
): number {
  if (typeof value !== 'number' || isNaN(value)) {
    return defaultValue;
  }
  return Math.max(min, Math.min(max, value));
}

/**
 * Validate that a value is a boolean
 */
export function validateBoolean(value: unknown, defaultValue: boolean): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  return defaultValue;
}

/**
 * Validate that a value is a non-empty string
 */
export function validateString(value: unknown, defaultValue: string): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  return defaultValue;
}



