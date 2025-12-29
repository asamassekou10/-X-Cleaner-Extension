/**
 * Action Executor - Executes delete and undo repost actions
 */

import { CleanerConfig } from '../../shared/types/config';
import { SelectorService } from '../services/selector-service';
import { delay, clickElement, closeMenus, addVisualFeedback, removeVisualFeedback } from '../services/dom-utils';
import { logger } from '../../shared/utils/logger';

export enum ActionType {
  DELETE_TWEET = 'DELETE_TWEET',
  UNDO_REPOST = 'UNDO_REPOST',
}

export interface ActionResult {
  success: boolean;
  type: ActionType;
  error?: string;
}

/**
 * Action Executor - Handles execution of delete and undo repost actions
 */
export class ActionExecutor {
  private config: CleanerConfig;
  private selectorService: SelectorService;

  constructor(config: CleanerConfig, selectorService: SelectorService) {
    this.config = config;
    this.selectorService = selectorService;
  }

  /**
   * Execute undo repost action
   */
  async executeUndoRepost(unretweetButton: HTMLElement): Promise<ActionResult> {
    try {
      logger.debug('Executing undo repost');

      // Add visual feedback if enabled
      if (this.config.behavior.showVisualFeedback) {
        addVisualFeedback(unretweetButton, { border: '4px solid purple' });
      }

      await delay(this.config.delays.click);

      // Click the unretweet button
      if (!clickElement(unretweetButton)) {
        return { success: false, type: ActionType.UNDO_REPOST, error: 'Failed to click button' };
      }

      await delay(this.config.delays.menuOpen);

      // Find and click "Undo repost" option
      // Try case-insensitive search with multiple patterns
      const menuItems = this.selectorService.findMenuItems();
      const undoOption = menuItems.find((item) => {
        const text = item.innerText.toLowerCase().trim();
        return (
          text.includes('undo repost') ||
          (text.includes('undo') && text.includes('repost')) ||
          text === 'undo repost' ||
          text.includes('remove repost')
        );
      });

      if (!undoOption) {
        logger.warn('Undo repost option not found, closing menu');
        closeMenus();
        return { success: false, type: ActionType.UNDO_REPOST, error: 'Menu option not found' };
      }

      if (this.config.behavior.showVisualFeedback) {
        addVisualFeedback(undoOption, { backgroundColor: 'yellow' });
        removeVisualFeedback(unretweetButton);
      }

      await delay(this.config.delays.click);

      if (!clickElement(undoOption)) {
        return { success: false, type: ActionType.UNDO_REPOST, error: 'Failed to click menu option' };
      }

      await delay(this.config.delays.confirmation);

      // Handle confirmation dialog if present
      const confirmButton = await this.selectorService.findConfirmationButton();
      if (confirmButton) {
        if (!clickElement(confirmButton)) {
          return {
            success: false,
            type: ActionType.UNDO_REPOST,
            error: 'Failed to click confirmation',
          };
        }
        await delay(this.config.delays.confirmation);
      }

      // Clean up visual feedback
      if (this.config.behavior.showVisualFeedback) {
        removeVisualFeedback(undoOption);
      }

      logger.info('Successfully undid repost');
      return { success: true, type: ActionType.UNDO_REPOST };
    } catch (error) {
      logger.error('Error executing undo repost', error);
      return {
        success: false,
        type: ActionType.UNDO_REPOST,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Execute delete tweet action
   */
  async executeDeleteTweet(caretButton: HTMLElement): Promise<ActionResult> {
    try {
      logger.debug('Executing delete tweet');

      // Click the caret button to open menu
      if (!clickElement(caretButton)) {
        return { success: false, type: ActionType.DELETE_TWEET, error: 'Failed to click caret' };
      }

      await delay(this.config.delays.menuOpen);

      // Find and click "Delete" option
      const deleteOption = this.selectorService.findMenuItemByText(this.config.selectors.deleteText);

      if (!deleteOption) {
        logger.info('Delete option not found - this tweet is not yours, skipping');
        closeMenus();
        // Return success: false but with a special error code so we can skip it
        return { success: false, type: ActionType.DELETE_TWEET, error: 'NOT_OWN_TWEET' };
      }

      if (this.config.behavior.showVisualFeedback) {
        addVisualFeedback(deleteOption, { backgroundColor: 'red' });
      }

      await delay(this.config.delays.click);

      if (!clickElement(deleteOption)) {
        return { success: false, type: ActionType.DELETE_TWEET, error: 'Failed to click menu option' };
      }

      await delay(this.config.delays.confirmation);

      // Handle confirmation dialog
      const confirmButton = await this.selectorService.findConfirmationButton();
      if (confirmButton) {
        if (!clickElement(confirmButton)) {
          return {
            success: false,
            type: ActionType.DELETE_TWEET,
            error: 'Failed to click confirmation',
          };
        }

        // Wait longer for server processing
        await delay(this.config.delays.confirmation * 2);
      } else {
        // If no confirmation dialog, wait a bit anyway
        await delay(this.config.delays.confirmation);
      }

      // Clean up visual feedback
      if (this.config.behavior.showVisualFeedback) {
        removeVisualFeedback(deleteOption);
      }

      logger.info('Successfully deleted tweet');
      return { success: true, type: ActionType.DELETE_TWEET };
    } catch (error) {
      logger.error('Error executing delete tweet', error);
      return {
        success: false,
        type: ActionType.DELETE_TWEET,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: CleanerConfig): void {
    this.config = config;
  }
}

