import { ExtensionMessage, MessageResponse, MessageType } from '../shared/types/messages';
import { CleanerStatus } from '../shared/types/state';
import { stateManager } from './state-manager';
import { logger } from '../shared/utils/logger';

/**
 * Message Handler - Handles inter-component communication
 */
export class MessageHandler {
  /**
   * Handle incoming messages
   */
  async handleMessage(
    message: ExtensionMessage,
    sender: chrome.runtime.MessageSender
  ): Promise<MessageResponse | void> {
    logger.debug('Received message', message.type, { sender });

    try {
      switch (message.type) {
        case MessageType.START_CLEANER:
          return this.handleStartCleaner(message);

        case MessageType.STOP_CLEANER:
          return this.handleStopCleaner(message);

        case MessageType.PAUSE_CLEANER:
          return this.handlePauseCleaner(message);

        case MessageType.RESUME_CLEANER:
          return this.handleResumeCleaner(message);

        case MessageType.GET_CONFIG:
          return this.handleGetConfig();

        case MessageType.UPDATE_CONFIG:
          return this.handleUpdateConfig(message);

        case MessageType.GET_STATE:
          return this.handleGetState();

        default:
          logger.warn('Unknown message type', message.type);
          return { success: false, error: 'Unknown message type' };
      }
    } catch (error) {
      logger.error('Error handling message', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async handleStartCleaner(
    message: ExtensionMessage
  ): Promise<MessageResponse> {
    if (message.type !== MessageType.START_CLEANER) {
      return { success: false, error: 'Invalid message type' };
    }

    const tabId = message.tabId;
    const currentState = stateManager.getState();

    // Check if cleaner is already running on this tab
    if (currentState.activeTabs.has(tabId)) {
      const tabState = currentState.activeTabs.get(tabId);
      if (tabState?.status === CleanerStatus.RUNNING) {
        return { success: false, error: 'Cleaner already running on this tab' };
      }
    }

    // Set tab state to running
    stateManager.setTabState(tabId, {
      status: CleanerStatus.RUNNING,
      startTime: Date.now(),
      progress: {
        processed: 0,
        deleted: 0,
        repostsUndone: 0,
        errors: 0,
      },
    });

    stateManager.setStatus(CleanerStatus.RUNNING);
    stateManager.resetSession();

    return { success: true, data: { tabId } };
  }

  private async handleStopCleaner(message: ExtensionMessage): Promise<MessageResponse> {
    if (message.type !== MessageType.STOP_CLEANER) {
      return { success: false, error: 'Invalid message type' };
    }

    const tabId = message.tabId;
    stateManager.removeTabState(tabId);

    const currentState = stateManager.getState();
    if (currentState.activeTabs.size === 0) {
      stateManager.setStatus(CleanerStatus.IDLE);
    }

    return { success: true, data: { tabId } };
  }

  private async handlePauseCleaner(
    message: ExtensionMessage
  ): Promise<MessageResponse> {
    if (message.type !== MessageType.PAUSE_CLEANER) {
      return { success: false, error: 'Invalid message type' };
    }

    const tabId = message.tabId;
    const tabState = stateManager.getState().activeTabs.get(tabId);

    if (!tabState) {
      return { success: false, error: 'Tab not found' };
    }

    stateManager.setTabState(tabId, {
      status: CleanerStatus.PAUSED,
      pauseTime: Date.now(),
    });

    return { success: true, data: { tabId } };
  }

  private async handleResumeCleaner(
    message: ExtensionMessage
  ): Promise<MessageResponse> {
    if (message.type !== MessageType.RESUME_CLEANER) {
      return { success: false, error: 'Invalid message type' };
    }

    const tabId = message.tabId;
    const tabState = stateManager.getState().activeTabs.get(tabId);

    if (!tabState) {
      return { success: false, error: 'Tab not found' };
    }

    if (tabState.status !== CleanerStatus.PAUSED) {
      return { success: false, error: 'Tab is not paused' };
    }

    stateManager.setTabState(tabId, {
      status: CleanerStatus.RUNNING,
      pauseTime: undefined,
    });

    return { success: true, data: { tabId } };
  }

  private async handleGetConfig(): Promise<MessageResponse> {
    const config = stateManager.getConfig();
    return { success: true, data: config };
  }

  private async handleUpdateConfig(
    message: ExtensionMessage
  ): Promise<MessageResponse> {
    if (message.type !== MessageType.UPDATE_CONFIG) {
      return { success: false, error: 'Invalid message type' };
    }

    await stateManager.setConfig(message.config);
    return { success: true, data: stateManager.getConfig() };
  }

  private async handleGetState(): Promise<MessageResponse> {
    const state = stateManager.getState();
    // Convert Map to Object for serialization
    const serializableState = {
      ...state,
      activeTabs: Object.fromEntries(state.activeTabs),
    };
    return { success: true, data: serializableState };
  }
}

// Export singleton instance
export const messageHandler = new MessageHandler();



