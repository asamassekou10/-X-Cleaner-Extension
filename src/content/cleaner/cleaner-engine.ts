/**
 * Cleaner Engine - Main cleaning logic
 */

import { CleanerConfig } from '../../shared/types/config';
import { CleanerStatus } from '../../shared/types/state';
import { SelectorService } from '../services/selector-service';
import { ActionExecutor, ActionType } from './action-executor';
import { delay, scrollIntoView, scrollBy } from '../services/dom-utils';
import { logger } from '../../shared/utils/logger';
import { MessageType, ProgressUpdateMessage } from '../../shared/types/messages';

export interface CleanerEngineOptions {
  config: CleanerConfig;
  onProgress?: (progress: {
    processed: number;
    deleted: number;
    repostsUndone: number;
    errors: number;
  }) => void;
  onError?: (error: Error) => void;
}

/**
 * Cleaner Engine - Main logic for cleaning tweets and reposts
 */
export class CleanerEngine {
  private config: CleanerConfig;
  private selectorService: SelectorService;
  private actionExecutor: ActionExecutor;
  private status: CleanerStatus = CleanerStatus.IDLE;
  private stopRequested: boolean = false;
  private pauseRequested: boolean = false;

  private progress = {
    processed: 0,
    deleted: 0,
    repostsUndone: 0,
    errors: 0,
  };

  private onProgress?: CleanerEngineOptions['onProgress'];
  private onError?: CleanerEngineOptions['onError'];

  constructor(options: CleanerEngineOptions) {
    this.config = options.config;
    this.onProgress = options.onProgress;
    this.onError = options.onError;

    this.selectorService = new SelectorService(this.config);
    this.actionExecutor = new ActionExecutor(this.config, this.selectorService);
  }

  /**
   * Start the cleaner
   */
  async start(): Promise<void> {
    if (this.status === CleanerStatus.RUNNING) {
      logger.warn('Cleaner already running');
      return;
    }

    this.status = CleanerStatus.RUNNING;
    this.stopRequested = false;
    this.pauseRequested = false;
    this.progress = {
      processed: 0,
      deleted: 0,
      repostsUndone: 0,
      errors: 0,
    };

    logger.info('Cleaner engine started');

    try {
      await this.run();
    } catch (error) {
      logger.error('Cleaner engine error', error);
      this.status = CleanerStatus.ERROR;
      if (this.onError && error instanceof Error) {
        this.onError(error);
      }
    }
  }

  /**
   * Stop the cleaner
   */
  stop(): void {
    logger.info('Stop requested');
    this.stopRequested = true;
    this.status = CleanerStatus.STOPPING;
  }

  /**
   * Pause the cleaner
   */
  pause(): void {
    logger.info('Pause requested');
    this.pauseRequested = true;
    this.status = CleanerStatus.PAUSED;
    // Send progress update when pausing
    this.notifyProgress();
  }

  /**
   * Resume the cleaner
   */
  resume(): void {
    logger.info('Resume requested');
    this.pauseRequested = false;
    this.status = CleanerStatus.RUNNING;
    // Send progress update when resuming
    this.notifyProgress();
  }

  /**
   * Get current status
   */
  getStatus(): CleanerStatus {
    return this.status;
  }

  /**
   * Get current progress
   */
  getProgress() {
    return { ...this.progress };
  }

  /**
   * Main cleaning loop
   */
  private async run(): Promise<void> {
    logger.info('Cleaner loop started');
    while (!this.stopRequested) {
      // Check for pause - wait in a loop until resumed
      if (this.pauseRequested) {
        logger.debug('Cleaner is paused, waiting...');
        await delay(500);
        continue;
      }

      // Check if we should stop
      if (this.stopRequested) {
        logger.info('Stop requested, breaking loop');
        break;
      }

      // Check session limits
      if (
        this.config.limits.maxTweetsPerSession !== null &&
        this.progress.processed >= this.config.limits.maxTweetsPerSession
      ) {
        logger.info('Session limit reached');
        break;
      }

      // Check error limits
      if (this.progress.errors >= this.config.limits.pauseAfterErrors) {
        logger.warn('Too many errors, pausing');
        this.pause();
        continue;
      }

      // Find first tweet using raw selector (matching working script)
      const tweetElement = document.querySelector('[data-testid="tweet"]') as HTMLElement;

      if (!tweetElement) {
        // No tweets found, scroll if enabled
        if (this.config.behavior.autoScroll) {
          logger.debug('No tweets found, scrolling...');
          scrollBy(0, 300);
          await delay(this.config.delays.scroll);
        } else {
          // If auto-scroll is disabled and no tweets, wait a bit before checking again
          await delay(this.config.delays.scroll);
        }
        continue;
      }

      // Scroll tweet into view
      tweetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await delay(this.config.delays.click);

      // Process the tweet (matching working script logic)
      const success = await this.processTweetElement(tweetElement);

      // Always remove from DOM after processing (matching working script)
      if (this.config.behavior.removeFromDOM) {
        tweetElement.remove();
      }

      // Notify progress after each tweet
      this.notifyProgress();

      // Delay between actions
      await delay(this.config.delays.betweenActions);
    }

    this.status = CleanerStatus.IDLE;
    logger.info('Cleaner engine stopped');
  }

  /**
   * Process a single tweet element (matching working script logic)
   */
  private async processTweetElement(tweetElement: HTMLElement): Promise<boolean> {
    try {
      this.progress.processed++;

      // --- RETWEET LOGIC (Green Button) ---
      // Look for the button that has the 'unretweet' test ID (Green button)
      const unretweetBtn = tweetElement.querySelector('[data-testid="unretweet"]') as HTMLElement;

      if (unretweetBtn) {
        logger.info('Found Green Retweet Button');

        // Visual debug if enabled
        if (this.config.behavior.showVisualFeedback) {
          unretweetBtn.style.border = '4px solid purple';
        }
        await delay(500);

        unretweetBtn.click();
        await delay(this.config.delays.menuOpen); // Wait for menu to appear

        // Find the menu item that says "Undo repost" (Case Insensitive)
        const menuItems = Array.from(document.querySelectorAll('[role="menuitem"]')) as HTMLElement[];
        const undoOption = menuItems.find((el) =>
          el.innerText.toLowerCase().includes('undo repost')
        );

        if (undoOption) {
          logger.info("Found 'Undo repost' option");

          // Visual debug if enabled
          if (this.config.behavior.showVisualFeedback) {
            undoOption.style.backgroundColor = 'yellow';
          }
          await delay(this.config.delays.click);

          undoOption.click();

          // Retweets usually don't ask for confirmation, but we wait just in case
          await delay(this.config.delays.confirmation);
          const confirm = document.querySelector('[data-testid="confirmationSheetConfirm"]') as HTMLElement;
          if (confirm) {
            confirm.click();
          }

          // Wait for X to process the undo
          await delay(this.config.delays.betweenActions);
          this.progress.repostsUndone++;
          return true;
        } else {
          logger.warn("Menu opened, but could not find 'Undo repost' text.");
          document.body.click(); // Close menu
          return true; // Continue processing
        }
      }

      // --- NORMAL TWEET LOGIC (Three Dots) ---
      const moreBtn = tweetElement.querySelector('[data-testid="caret"]') as HTMLElement;
      if (moreBtn) {
        // Check if it's YOUR tweet (Delete) or someone else's (Block/Mute)
        // We click it to find out
        moreBtn.click();
        await delay(this.config.delays.menuOpen);

        const menuItems = Array.from(document.querySelectorAll('[role="menuitem"]')) as HTMLElement[];
        const deleteOption = menuItems.find((el) => el.innerText.includes('Delete'));

        if (deleteOption) {
          // Visual debug if enabled
          if (this.config.behavior.showVisualFeedback) {
            deleteOption.style.backgroundColor = 'red';
          }
          await delay(this.config.delays.click);
          deleteOption.click();

          await delay(this.config.delays.confirmation);
          const confirm = document.querySelector('[data-testid="confirmationSheetConfirm"]') as HTMLElement;
          if (confirm) {
            confirm.click();
            await delay(5000); // Wait for server
          }
          this.progress.deleted++;
          this.notifyProgress(); // Update immediately
          return true;
        } else {
          // It's not deletable (maybe someone else's tweet in a thread), close menu
          logger.info('Tweet is not deletable (not owned by user), skipping');
          document.body.click();
          return true; // Continue processing
        }
      }

      // No actionable buttons found
      logger.info('Tweet has no actionable buttons - skipping');
      return true; // Continue processing
    } catch (error) {
      this.progress.errors++;
      logger.error('Error processing tweet', error);
      if (this.onError && error instanceof Error) {
        this.onError(error);
      }
      return true; // Continue processing even on error
    }
  }

  /**
   * Notify progress update
   */
  private notifyProgress(): void {
    if (this.onProgress) {
      this.onProgress({
        processed: this.progress.processed,
        deleted: this.progress.deleted,
        repostsUndone: this.progress.repostsUndone,
        errors: this.progress.errors,
      });
    }

    // Also send message to background
    try {
      chrome.runtime.sendMessage<ProgressUpdateMessage>({
        type: MessageType.PROGRESS_UPDATE,
        progress: { ...this.progress },
        tabId: (globalThis as { tabId?: number }).tabId || 0,
      });
    } catch (error) {
      // Ignore errors if background is not available
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: CleanerConfig): void {
    this.config = config;
    this.selectorService.updateConfig(config);
    this.actionExecutor.updateConfig(config);
  }
}

