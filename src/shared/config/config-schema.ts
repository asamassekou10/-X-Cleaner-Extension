import { CleanerConfig } from '../types/config';
import { defaultConfig } from './default-config';

/**
 * Configuration validation schema
 */
export interface ConfigValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: CleanerConfig;
}

/**
 * Validates and sanitizes configuration
 */
export function validateConfig(config: Partial<CleanerConfig>): ConfigValidationResult {
  const errors: string[] = [];
  const sanitized: CleanerConfig = { ...defaultConfig, ...config };

  // Validate delays
  if (sanitized.delays.scroll < 0) {
    errors.push('scroll delay must be >= 0');
    sanitized.delays.scroll = defaultConfig.delays.scroll;
  }
  if (sanitized.delays.click < 0) {
    errors.push('click delay must be >= 0');
    sanitized.delays.click = defaultConfig.delays.click;
  }
  if (sanitized.delays.confirmation < 0) {
    errors.push('confirmation delay must be >= 0');
    sanitized.delays.confirmation = defaultConfig.delays.confirmation;
  }
  if (sanitized.delays.betweenActions < 0) {
    errors.push('betweenActions delay must be >= 0');
    sanitized.delays.betweenActions = defaultConfig.delays.betweenActions;
  }

  // Validate limits
  if (
    sanitized.limits.maxTweetsPerSession !== null &&
    sanitized.limits.maxTweetsPerSession < 1
  ) {
    errors.push('maxTweetsPerSession must be >= 1 or null');
    sanitized.limits.maxTweetsPerSession = defaultConfig.limits.maxTweetsPerSession;
  }
  if (sanitized.limits.pauseAfterErrors < 1) {
    errors.push('pauseAfterErrors must be >= 1');
    sanitized.limits.pauseAfterErrors = defaultConfig.limits.pauseAfterErrors;
  }
  if (sanitized.limits.maxConcurrentTabs < 1) {
    errors.push('maxConcurrentTabs must be >= 1');
    sanitized.limits.maxConcurrentTabs = defaultConfig.limits.maxConcurrentTabs;
  }

  // Validate selectors (must be non-empty strings)
  Object.entries(sanitized.selectors).forEach(([key, value]) => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      errors.push(`selector ${key} must be a non-empty string`);
      (sanitized.selectors as Record<string, string>)[key] = (
        defaultConfig.selectors as Record<string, string>
      )[key];
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    sanitized: errors.length === 0 ? sanitized : undefined,
  };
}



