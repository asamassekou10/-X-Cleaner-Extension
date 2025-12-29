/**
 * State type definitions
 */

export enum CleanerStatus {
  IDLE = 'idle',
  RUNNING = 'running',
  PAUSED = 'paused',
  STOPPING = 'stopping',
  ERROR = 'error',
}

export interface CleanerStats {
  totalProcessed: number;
  totalDeleted: number;
  totalRepostsUndone: number;
  totalErrors: number;
  lastRunTime?: number;
  sessionStartTime?: number;
  currentSession: {
    processed: number;
    deleted: number;
    repostsUndone: number;
    errors: number;
  };
}

export interface TabState {
  tabId: number;
  status: CleanerStatus;
  progress: {
    processed: number;
    deleted: number;
    repostsUndone: number;
    errors: number;
  };
  startTime?: number;
  pauseTime?: number;
}

// Forward declaration - actual type imported where needed
export interface ExtensionState {
  status: CleanerStatus;
  activeTabs: Map<number, TabState>;
  stats: CleanerStats;
}

