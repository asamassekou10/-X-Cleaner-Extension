import { CleanerStatus, CleanerStats, TabState } from '../shared/types/state';
import { CleanerConfig } from '../shared/types/config';
import { StorageManager } from '../shared/storage/storage-manager';
import { StorageKeys } from '../shared/storage/storage-keys';
import { defaultConfig } from '../shared/config/default-config';

export interface ExtensionState {
  status: CleanerStatus;
  activeTabs: Map<number, TabState>;
  stats: CleanerStats;
  config: CleanerConfig;
}

/**
 * State Manager - Manages extension state and persistence
 */
export class StateManager {
  private state: ExtensionState;
  private listeners: Set<(state: ExtensionState) => void> = new Set();

  constructor() {
    this.state = this.getInitialState();
    this.loadState();
    this.setupStorageListener();
  }

  private getInitialState(): ExtensionState {
    return {
      status: CleanerStatus.IDLE,
      activeTabs: new Map(),
      stats: {
        totalProcessed: 0,
        totalDeleted: 0,
        totalRepostsUndone: 0,
        totalErrors: 0,
        currentSession: {
          processed: 0,
          deleted: 0,
          repostsUndone: 0,
          errors: 0,
        },
      },
      config: defaultConfig,
    };
  }

  /**
   * Get current state
   */
  getState(): ExtensionState {
    return { ...this.state };
  }

  /**
   * Get status
   */
  getStatus(): CleanerStatus {
    return this.state.status;
  }

  /**
   * Get stats
   */
  getStats(): CleanerStats {
    return { ...this.state.stats };
  }

  /**
   * Get config
   */
  getConfig(): CleanerConfig {
    return { ...this.state.config };
  }

  /**
   * Update status
   */
  setStatus(status: CleanerStatus): void {
    this.state.status = status;
    this.notifyListeners();
    this.saveState();
  }

  /**
   * Update config
   */
  async setConfig(config: Partial<CleanerConfig>): Promise<void> {
    this.state.config = { ...this.state.config, ...config };
    this.notifyListeners();
    await StorageManager.set(StorageKeys.CONFIG, this.state.config);
  }

  /**
   * Add or update tab state
   */
  setTabState(tabId: number, tabState: Partial<TabState>): void {
    const current = this.state.activeTabs.get(tabId) || {
      tabId,
      status: CleanerStatus.IDLE,
      progress: {
        processed: 0,
        deleted: 0,
        repostsUndone: 0,
        errors: 0,
      },
    };

    const updated: TabState = {
      ...current,
      ...tabState,
      tabId,
    };

    this.state.activeTabs.set(tabId, updated);
    this.notifyListeners();
    this.saveState();
  }

  /**
   * Remove tab state
   */
  removeTabState(tabId: number): void {
    this.state.activeTabs.delete(tabId);
    if (this.state.activeTabs.size === 0) {
      this.state.status = CleanerStatus.IDLE;
    }
    this.notifyListeners();
    this.saveState();
  }

  /**
   * Update stats
   */
  updateStats(updates: Partial<CleanerStats['currentSession']>): void {
    this.state.stats.currentSession = {
      ...this.state.stats.currentSession,
      ...updates,
    };

    this.state.stats.totalProcessed += updates.processed || 0;
    this.state.stats.totalDeleted += updates.deleted || 0;
    this.state.stats.totalRepostsUndone += updates.repostsUndone || 0;
    this.state.stats.totalErrors += updates.errors || 0;

    this.notifyListeners();
    this.saveState();
  }

  /**
   * Reset session stats
   */
  resetSession(): void {
    this.state.stats.currentSession = {
      processed: 0,
      deleted: 0,
      repostsUndone: 0,
      errors: 0,
    };
    this.state.stats.sessionStartTime = Date.now();
    this.notifyListeners();
    this.saveState();
  }

  /**
   * Add state change listener
   */
  addListener(listener: (state: ExtensionState) => void): void {
    this.listeners.add(listener);
  }

  /**
   * Remove state change listener
   */
  removeListener(listener: (state: ExtensionState) => void): void {
    this.listeners.delete(listener);
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(): void {
    const stateCopy = this.getState();
    this.listeners.forEach((listener) => {
      try {
        listener(stateCopy);
      } catch (error) {
        console.error('Error in state listener:', error);
      }
    });
  }

  /**
   * Load state from storage
   */
  private async loadState(): Promise<void> {
    try {
      const [config, stats] = await Promise.all([
        StorageManager.get<CleanerConfig>(StorageKeys.CONFIG),
        StorageManager.get<CleanerStats>(StorageKeys.STATS),
      ]);

      if (config) {
        this.state.config = config;
      }

      if (stats) {
        this.state.stats = {
          ...this.state.stats,
          ...stats,
          currentSession: stats.currentSession || this.state.stats.currentSession,
        };
      }
    } catch (error) {
      console.error('Error loading state:', error);
    }
  }

  /**
   * Save state to storage
   */
  private async saveState(): Promise<void> {
    try {
      await StorageManager.setMany({
        [StorageKeys.STATS]: this.state.stats,
        [StorageKeys.CONFIG]: this.state.config,
      });
    } catch (error) {
      console.error('Error saving state:', error);
    }
  }

  /**
   * Setup storage change listener
   */
  private setupStorageListener(): void {
    StorageManager.addListener((changes) => {
      if (changes[StorageKeys.CONFIG]) {
        this.state.config = changes[StorageKeys.CONFIG].newValue || this.state.config;
        this.notifyListeners();
      }
      if (changes[StorageKeys.STATS]) {
        this.state.stats = changes[StorageKeys.STATS].newValue || this.state.stats;
        this.notifyListeners();
      }
    });
  }
}

// Export singleton instance
export const stateManager = new StateManager();



