/**
 * Selector Service - Handles DOM element selection
 */

import { CleanerConfig } from '../../shared/types/config';
import { XSelectors } from '../../shared/selectors/x-selectors';
import { waitForElement } from './dom-utils';

export interface TweetElement {
  element: HTMLElement;
  isRepost: boolean;
  unretweetButton?: HTMLElement;
  caretButton?: HTMLElement;
}

/**
 * Selector Service for finding and identifying tweet elements
 */
export class SelectorService {
  private config: CleanerConfig;

  constructor(config: CleanerConfig) {
    this.config = config;
  }

  /**
   * Find the first visible tweet
   */
  findFirstTweet(): TweetElement | null {
    const tweetElement = document.querySelector(this.config.selectors.tweet) as HTMLElement;
    if (!tweetElement) {
      return null;
    }

    return this.analyzeTweet(tweetElement);
  }

  /**
   * Find all visible tweets
   */
  findAllTweets(): TweetElement[] {
    const tweetElements = document.querySelectorAll(this.config.selectors.tweet);
    return Array.from(tweetElements)
      .map((el) => this.analyzeTweet(el as HTMLElement))
      .filter((tweet) => tweet !== null) as TweetElement[];
  }

  /**
   * Analyze a tweet element to determine its type and action buttons
   */
  analyzeTweet(element: HTMLElement): TweetElement | null {
    if (!element) {
      return null;
    }

    // Check for unretweet button (indicates it's a repost you've made)
    // This is the green button that shows "Undo repost" when clicked
    let unretweetButton = element.querySelector(
      this.config.selectors.unretweet
    ) as HTMLElement;

    // If not found with standard selector, try finding by aria-label or button text
    if (!unretweetButton) {
      // Look for retweet button that might be in a different state
      const retweetButtons = element.querySelectorAll('button[data-testid="retweet"]');
      for (const btn of Array.from(retweetButtons)) {
        const ariaLabel = btn.getAttribute('aria-label') || '';
        // If it's already retweeted (green), it should have unretweet functionality
        if (ariaLabel.toLowerCase().includes('undo') || ariaLabel.toLowerCase().includes('repost')) {
          unretweetButton = btn as HTMLElement;
          break;
        }
      }
    }

    // Check for caret button (for regular tweets - three dots menu)
    const caretButton = element.querySelector(this.config.selectors.caret) as HTMLElement;

    return {
      element,
      isRepost: !!unretweetButton,
      unretweetButton: unretweetButton || undefined,
      caretButton: caretButton || undefined,
    };
  }

  /**
   * Find menu items in the current DOM
   */
  findMenuItems(): HTMLElement[] {
    return Array.from(document.querySelectorAll(this.config.selectors.menuitem)) as HTMLElement[];
  }

  /**
   * Find menu item by text content (case-insensitive)
   */
  findMenuItemByText(text: string): HTMLElement | null {
    const menuItems = this.findMenuItems();
    return (
      menuItems.find((item) => item.innerText.toLowerCase().includes(text.toLowerCase())) || null
    );
  }

  /**
   * Find confirmation button
   */
  async findConfirmationButton(timeout: number = 3000): Promise<HTMLElement | null> {
    const button = await waitForElement(this.config.selectors.confirmationSheetConfirm, timeout);
    return (button as HTMLElement) || null;
  }

  /**
   * Update configuration
   */
  updateConfig(config: CleanerConfig): void {
    this.config = config;
  }
}

