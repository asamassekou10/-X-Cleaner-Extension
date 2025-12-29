/**
 * X (Twitter) DOM selectors
 * Centralized selector definitions for maintainability
 */

export const XSelectors = {
  // Tweet containers
  TWEET: '[data-testid="tweet"]',
  TWEET_TEXT: '[data-testid="tweetText"]',

  // Action buttons
  UNRETWEET: '[data-testid="unretweet"]',
  RETWEET: '[data-testid="retweet"]',
  CARET: '[data-testid="caret"]',
  LIKE: '[data-testid="like"]',
  
  // Retweet button (green button between likes and comments)
  // Try multiple selectors to find the retweet button
  RETWEET_BUTTON: 'button[data-testid="retweet"], button[aria-label*="Repost"], button[aria-label*="repost"]',

  // Menus
  MENUITEM: '[role="menuitem"]',
  MENU: '[role="menu"]',

  // Confirmation dialogs
  CONFIRMATION_SHEET: '[data-testid="confirmationSheetConfirm"]',
  CONFIRMATION_DIALOG: '[role="dialog"]',

  // Text content (case-insensitive matching)
  UNDO_REPOST_TEXT: 'undo repost',
  DELETE_TEXT: 'Delete',

  // Utility selectors
  BODY: 'body',
  MAIN_CONTENT: '[role="main"]',
  ARTICLE: 'article',
} as const;

export type XSelector = typeof XSelectors[keyof typeof XSelectors];

