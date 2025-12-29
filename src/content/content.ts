/**
 * Content Script - Entry point for content script injection
 */

import { CleanerEngine } from './cleaner/cleaner-engine';
import { SelectorService } from './services/selector-service';
import { defaultConfig } from '../shared/config/default-config';
import { StorageManager } from '../shared/storage/storage-manager';
import { StorageKeys } from '../shared/storage/storage-keys';
import { MessageType, ExtensionMessage, StartCleanerMessage, CleanerStatusUpdateMessage } from '../shared/types/messages';
import { CleanerStatus } from '../shared/types/state';
import { CleanerConfig } from '../shared/types/config';
import { logger } from '../shared/utils/logger';

// Configure logger
logger.configure({
  enabled: true,
  level: 1, // INFO
  console: true,
});

let cleanerEngine: CleanerEngine | null = null;
let currentConfig: CleanerConfig = defaultConfig;

// Get tab ID from URL or chrome API
let tabId = 0;
try {
  chrome.runtime.sendMessage({ type: 'GET_TAB_ID' }, (response) => {
    if (response?.tabId) {
      tabId = response.tabId;
      (globalThis as { tabId?: number }).tabId = tabId;
    }
  });
} catch (error) {
  // Ignore
}

// Load configuration from storage
async function loadConfig(): Promise<void> {
  try {
    const storedConfig = await StorageManager.get<CleanerConfig>(StorageKeys.CONFIG);
    if (storedConfig) {
      currentConfig = storedConfig;
    }
  } catch (error) {
    logger.error('Error loading config', error);
  }
}

// Initialize configuration
loadConfig();

/**
 * Handle messages from background/popup
 */
chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void
  ) => {
    handleMessage(message)
      .then((response) => {
        sendResponse(response);
      })
      .catch((error) => {
        logger.error('Error handling message', error);
        sendResponse({ success: false, error: 'Internal error' });
      });

    return true; // Indicate async response
  }
);

/**
 * Handle incoming messages
 */
async function handleMessage(message: ExtensionMessage): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    logger.info('Received message:', message.type);
    switch (message.type) {
      case MessageType.START_CLEANER:
        return await handleStartCleaner(message as StartCleanerMessage);

      case MessageType.STOP_CLEANER:
        logger.info('STOP_CLEANER message received');
        return handleStopCleaner();

      case MessageType.PAUSE_CLEANER:
        logger.info('PAUSE_CLEANER message received');
        return handlePauseCleaner();

      case MessageType.RESUME_CLEANER:
        logger.info('RESUME_CLEANER message received');
        return handleResumeCleaner();

      default:
        logger.warn('Unknown message type:', message.type);
        return { success: false, error: 'Unknown message type' };
    }
  } catch (error) {
    logger.error('Error in handleMessage', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

/**
 * Start the cleaner
 */
async function handleStartCleaner(message: StartCleanerMessage): Promise<{ success: boolean; error?: string }> {
  if (cleanerEngine && cleanerEngine.getStatus() === CleanerStatus.RUNNING) {
    return { success: false, error: 'Cleaner already running' };
  }

  // Store tab ID
  tabId = message.tabId;
  (globalThis as { tabId?: number }).tabId = tabId;

  // Reload config
  await loadConfig();

  // Create and start cleaner engine
  cleanerEngine = new CleanerEngine({
    config: currentConfig,
    onProgress: (progress) => {
      // Progress updates are handled by the engine
      logger.info('Progress update', progress);
      // Send progress update to background and popup
      try {
        chrome.runtime.sendMessage({
          type: MessageType.PROGRESS_UPDATE,
          progress: progress,
          tabId: tabId,
        }).catch(() => {
          // Ignore errors
        });
      } catch (error) {
        // Ignore errors
      }
    },
    onError: (error) => {
      logger.error('Cleaner error', error);
      // Send error message to background
      chrome.runtime.sendMessage({
        type: MessageType.ERROR_OCCURRED,
        error: {
          message: error.message,
          details: error.stack,
        },
        tabId,
      }).catch(() => {
        // Ignore errors
      });
    },
  });

  cleanerEngine.start().catch((error) => {
    logger.error('Error starting cleaner', error);
  });

  // Send status update immediately after starting
  try {
    chrome.runtime.sendMessage({
      type: MessageType.CLEANER_STATUS_UPDATE,
      status: CleanerStatus.RUNNING,
      tabId: tabId,
    } as CleanerStatusUpdateMessage).catch(() => {
      // Ignore errors
    });
  } catch (error) {
    // Ignore errors
  }

  return { success: true };
}

/**
 * Stop the cleaner
 */
function handleStopCleaner(): { success: boolean } {
  console.log('Stop cleaner called');
  if (cleanerEngine) {
    cleanerEngine.stop();
    // Send status update
    try {
      chrome.runtime.sendMessage({
        type: MessageType.CLEANER_STATUS_UPDATE,
        status: CleanerStatus.IDLE,
        tabId: (globalThis as { tabId?: number }).tabId || 0,
      } as CleanerStatusUpdateMessage).catch(() => {
        // Ignore errors
      });
    } catch (error) {
      // Ignore errors
    }
    // Don't set to null immediately, let it finish stopping
    setTimeout(() => {
      cleanerEngine = null;
    }, 1000);
  }
  return { success: true };
}

/**
 * Pause the cleaner
 */
function handlePauseCleaner(): { success: boolean; error?: string } {
  console.log('Pause cleaner called');
  if (!cleanerEngine) {
    return { success: false, error: 'Cleaner not running' };
  }

  const status = cleanerEngine.getStatus();
  if (status !== CleanerStatus.RUNNING && status !== CleanerStatus.PAUSED) {
    return { success: false, error: 'Cleaner is not in a pausable state' };
  }

  cleanerEngine.pause();
  // Send status update
  try {
    chrome.runtime.sendMessage({
      type: MessageType.CLEANER_STATUS_UPDATE,
      status: CleanerStatus.PAUSED,
      tabId: (globalThis as { tabId?: number }).tabId || 0,
    } as CleanerStatusUpdateMessage).catch(() => {
      // Ignore errors
    });
  } catch (error) {
    // Ignore errors
  }
  return { success: true };
}

/**
 * Resume the cleaner
 */
function handleResumeCleaner(): { success: boolean; error?: string } {
  console.log('Resume cleaner called');
  if (!cleanerEngine) {
    return { success: false, error: 'Cleaner not running' };
  }

  if (cleanerEngine.getStatus() !== CleanerStatus.PAUSED) {
    return { success: false, error: 'Cleaner is not paused' };
  }

  cleanerEngine.resume();
  // Send status update
  try {
    chrome.runtime.sendMessage({
      type: MessageType.CLEANER_STATUS_UPDATE,
      status: CleanerStatus.RUNNING,
      tabId: (globalThis as { tabId?: number }).tabId || 0,
    } as CleanerStatusUpdateMessage).catch(() => {
      // Ignore errors
    });
  } catch (error) {
    // Ignore errors
  }
  return { success: true };
}

logger.info('Content script loaded');

