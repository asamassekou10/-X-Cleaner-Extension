/**
 * Storage key constants
 */
export const StorageKeys = {
  CONFIG: 'cleaner_config',
  STATE: 'cleaner_state',
  STATS: 'cleaner_stats',
  TABS: 'cleaner_tabs',
} as const;

export type StorageKey = typeof StorageKeys[keyof typeof StorageKeys];



