import { CleanerConfig } from '../types/config';

/**
 * Default configuration values
 */
export const defaultConfig: CleanerConfig = {
  delays: {
    scroll: 4000,
    click: 1000,
    confirmation: 2000,
    betweenActions: 3000,
    menuOpen: 1500,
  },
  limits: {
    maxTweetsPerSession: null, // Unlimited by default
    pauseAfterErrors: 3,
    maxConcurrentTabs: 1,
  },
  behavior: {
    autoScroll: true,
    removeFromDOM: true,
    showVisualFeedback: false,
    confirmBeforeDelete: false, // Already handled by X
  },
  selectors: {
    tweet: '[data-testid="tweet"]',
    unretweet: '[data-testid="unretweet"]',
    caret: '[data-testid="caret"]',
    menuitem: '[role="menuitem"]',
    confirmationSheetConfirm: '[data-testid="confirmationSheetConfirm"]',
    undoRepostText: 'undo repost',
    deleteText: 'Delete',
  },
  logging: {
    enabled: true,
    level: 'info',
    console: true,
  },
};



