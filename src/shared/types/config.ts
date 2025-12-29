/**
 * Configuration type definitions
 */

export interface CleanerConfig {
  delays: {
    scroll: number;
    click: number;
    confirmation: number;
    betweenActions: number;
    menuOpen: number;
  };
  limits: {
    maxTweetsPerSession: number | null; // null = unlimited
    pauseAfterErrors: number;
    maxConcurrentTabs: number;
  };
  behavior: {
    autoScroll: boolean;
    removeFromDOM: boolean;
    showVisualFeedback: boolean;
    confirmBeforeDelete: boolean;
  };
  selectors: {
    tweet: string;
    unretweet: string;
    caret: string;
    menuitem: string;
    confirmationSheetConfirm: string;
    undoRepostText: string;
    deleteText: string;
  };
  logging: {
    enabled: boolean;
    level: 'debug' | 'info' | 'warn' | 'error';
    console: boolean;
  };
}



