/**
 * Background Service Worker
 * Main entry point for background script
 */

import { messageHandler } from './message-handler';
import { stateManager } from './state-manager';
import { logger } from '../shared/utils/logger';
import { CleanerStatus } from '../shared/types/state';
import { MessageType } from '../shared/types/messages';

// Configure logger
logger.configure({
  enabled: true,
  level: 1, // INFO
  console: true,
});

logger.info('Background service worker started');

// Setup message listener
chrome.runtime.onMessage.addListener(
  (
    message: unknown,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void
  ) => {
    messageHandler
      .handleMessage(message as Parameters<typeof messageHandler.handleMessage>[0], sender)
      .then((response) => {
        sendResponse(response);
      })
      .catch((error) => {
        logger.error('Error in message handler', error);
        sendResponse({ success: false, error: 'Internal error' });
      });

    // Return true to indicate async response
    return true;
  }
);

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  logger.info('Extension installed/updated', details.reason);

  if (details.reason === 'install') {
    // First install - initialize default state
    logger.info('First install - initializing default state');
  } else if (details.reason === 'update') {
    // Extension updated
    logger.info('Extension updated', details.previousVersion);
  }
});

// Handle tab updates to clean up state when tabs close
chrome.tabs.onRemoved.addListener((tabId) => {
  const state = stateManager.getState();
  if (state.activeTabs.has(tabId)) {
    logger.info('Tab closed, removing state', tabId);
    stateManager.removeTabState(tabId);
  }
});

// Handle tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    const state = stateManager.getState();
    const tabState = state.activeTabs.get(tabId);

    // If tab is reloading and cleaner is running, stop it
    if (tabState && tabState.status === CleanerStatus.RUNNING) {
      logger.info('Tab reloading, stopping cleaner', tabId);
      stateManager.removeTabState(tabId);

      // Notify content script if it exists
      chrome.tabs.sendMessage(tabId, {
        type: MessageType.STOP_CLEANER,
        tabId,
      }).catch(() => {
        // Ignore errors if content script isn't loaded
      });
    }
  }
});

// Listen for state changes and update badge
stateManager.addListener((state) => {
  updateBadge(state.status);
});

/**
 * Update extension badge based on status
 */
function updateBadge(status: CleanerStatus): void {
  const badgeConfig = {
    [CleanerStatus.IDLE]: { text: '', color: [128, 128, 128, 255] },
    [CleanerStatus.RUNNING]: { text: '●', color: [46, 204, 113, 255] },
    [CleanerStatus.PAUSED]: { text: '⏸', color: [241, 196, 15, 255] },
    [CleanerStatus.STOPPING]: { text: '⏹', color: [231, 76, 60, 255] },
    [CleanerStatus.ERROR]: { text: '!', color: [231, 76, 60, 255] },
  };

  const config = badgeConfig[status] || badgeConfig[CleanerStatus.IDLE];
  chrome.action.setBadgeText({ text: config.text });
  chrome.action.setBadgeBackgroundColor({ color: config.color as [number, number, number, number] });
}

// Initialize badge
updateBadge(CleanerStatus.IDLE);

