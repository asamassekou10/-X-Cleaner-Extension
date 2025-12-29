/**
 * Popup UI Controller
 */

import { MessageType, ExtensionMessage, MessageResponse } from '../shared/types/messages';
import { CleanerStatus } from '../shared/types/state';

// UI Elements
const startBtn = document.getElementById('startBtn') as HTMLButtonElement;
const pauseBtn = document.getElementById('pauseBtn') as HTMLButtonElement;
const stopBtn = document.getElementById('stopBtn') as HTMLButtonElement;
const statusDot = document.getElementById('statusDot') as HTMLElement;
const statusText = document.getElementById('statusText') as HTMLElement;
const statProcessed = document.getElementById('statProcessed') as HTMLElement;
const statDeleted = document.getElementById('statDeleted') as HTMLElement;
const statReposts = document.getElementById('statReposts') as HTMLElement;
const statErrors = document.getElementById('statErrors') as HTMLElement;
const settingsLink = document.getElementById('settingsLink') as HTMLAnchorElement;

let currentTabId: number | null = null;
let currentStatus: CleanerStatus = CleanerStatus.IDLE;
let updateInterval: number | null = null;

/**
 * Initialize popup
 */
async function init(): Promise<void> {
  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.id) {
    currentTabId = tab.id;
    // Content script is automatically injected via manifest.json
  }

  // Load initial state
  await loadState();

  // Setup event listeners
  setupEventListeners();

  // Start periodic updates
  startPeriodicUpdates();

  // Listen for messages
  chrome.runtime.onMessage.addListener(handleMessage);
}

/**
 * Setup event listeners
 */
function setupEventListeners(): void {
  startBtn.addEventListener('click', handleStart);
  pauseBtn.addEventListener('click', handlePause);
  stopBtn.addEventListener('click', handleStop);
  settingsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
}

/**
 * Handle start button click
 */
async function handleStart(): Promise<void> {
  if (!currentTabId) {
    alert('No active tab found. Please navigate to X/Twitter first.');
    return;
  }

  try {
    // Check if we're on twitter.com or x.com
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab.url && !tab.url.includes('twitter.com') && !tab.url.includes('x.com')) {
      alert('Please navigate to X (twitter.com or x.com) first.');
      return;
    }

    const response = await sendMessage({
      type: MessageType.START_CLEANER,
      tabId: currentTabId,
    });

    if (response?.success) {
      // Status will be updated via CLEANER_STATUS_UPDATE message
      // But update immediately to provide instant feedback
      updateStatus(CleanerStatus.RUNNING);
    } else {
      const errorMsg = response?.error || 'Unknown error';
      console.error('Failed to start:', errorMsg);
      alert(`Failed to start: ${errorMsg}`);
    }
  } catch (error) {
    console.error('Error starting cleaner:', error);
    alert(`Failed to start cleaner: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Handle pause button click
 */
async function handlePause(): Promise<void> {
  if (!currentTabId) return;

  try {
    if (currentStatus === CleanerStatus.PAUSED) {
      // Resume
      const response = await sendMessage({
        type: MessageType.RESUME_CLEANER,
        tabId: currentTabId,
      });

      if (response?.success) {
        updateStatus(CleanerStatus.RUNNING);
      }
    } else {
      // Pause
      const response = await sendMessage({
        type: MessageType.PAUSE_CLEANER,
        tabId: currentTabId,
      });

      if (response?.success) {
        updateStatus(CleanerStatus.PAUSED);
      }
    }
  } catch (error) {
    console.error('Error pausing/resuming cleaner:', error);
  }
}

/**
 * Handle stop button click
 */
async function handleStop(): Promise<void> {
  // Prevent clicks when disabled
  if (stopBtn.disabled) {
    return;
  }

  if (!currentTabId) return;

  try {
    console.log('Stopping cleaner...');
    stopBtn.disabled = true;
    stopBtn.style.opacity = '0.5';
    
    const response = await sendMessage({
      type: MessageType.STOP_CLEANER,
      tabId: currentTabId,
    });

    if (response?.success) {
      updateStatus(CleanerStatus.IDLE);
    } else {
      console.error('Failed to stop:', response?.error);
      // Re-enable on error
      updateStatus(currentStatus);
    }
  } catch (error) {
    console.error('Error stopping cleaner:', error);
    // Re-enable on error
    updateStatus(currentStatus);
  }
}

/**
 * Load state from background
 */
async function loadState(): Promise<void> {
  try {
    const response = await sendMessage({ type: MessageType.GET_STATE });
    if (response?.success && response.data) {
      const state = response.data as { status: CleanerStatus; stats: unknown };
      // Only update status if we don't have a more recent status from real-time updates
      // This prevents overwriting RUNNING/PAUSED status with stale IDLE from background
      if (currentStatus === CleanerStatus.IDLE || currentStatus === CleanerStatus.ERROR) {
        updateStatus(state.status);
      }
      // Stats are handled separately via PROGRESS_UPDATE messages
    }
  } catch (error) {
    console.error('Error loading state:', error);
  }
}

/**
 * Update status display
 */
function updateStatus(status: CleanerStatus): void {
  currentStatus = status;

  // Update status dot
  statusDot.className = 'status-dot';
  statusDot.classList.add(status);

  // Update status text
  const statusLabels: Record<CleanerStatus, string> = {
    [CleanerStatus.IDLE]: 'Ready',
    [CleanerStatus.RUNNING]: 'Running',
    [CleanerStatus.PAUSED]: 'Paused',
    [CleanerStatus.STOPPING]: 'Stopping',
    [CleanerStatus.ERROR]: 'Error',
  };
  statusText.textContent = statusLabels[status] || 'Unknown';

  // Update button states - correct logic:
  // Start: disabled when RUNNING or PAUSED (can't start if already running)
  // Pause: enabled when RUNNING or PAUSED (can pause/resume)
  // Stop: enabled when RUNNING or PAUSED (can always stop)
  startBtn.disabled = status === CleanerStatus.RUNNING || status === CleanerStatus.PAUSED;
  pauseBtn.disabled = status === CleanerStatus.IDLE || status === CleanerStatus.STOPPING;
  stopBtn.disabled = status === CleanerStatus.IDLE;
  
  // Remove any inline styles that might interfere
  startBtn.style.opacity = '';
  startBtn.style.cursor = '';
  startBtn.style.pointerEvents = '';
  pauseBtn.style.opacity = '';
  pauseBtn.style.cursor = '';
  pauseBtn.style.pointerEvents = '';
  stopBtn.style.opacity = '';
  stopBtn.style.cursor = '';
  stopBtn.style.pointerEvents = '';
  
  // Force button state update
  startBtn.setAttribute('aria-disabled', startBtn.disabled.toString());
  pauseBtn.setAttribute('aria-disabled', pauseBtn.disabled.toString());
  stopBtn.setAttribute('aria-disabled', stopBtn.disabled.toString());
  
  console.log('Button states updated:', {
    status,
    startDisabled: startBtn.disabled,
    pauseDisabled: pauseBtn.disabled,
    stopDisabled: stopBtn.disabled,
  });

  // Update pause button text
  if (status === CleanerStatus.PAUSED) {
    pauseBtn.innerHTML = '<span class="btn-icon">▶</span> Resume';
  } else {
    pauseBtn.innerHTML = '<span class="btn-icon">⏸</span> Pause';
  }
}

/**
 * Update stats display
 */
function updateStats(stats: {
  currentSession: { processed: number; deleted: number; repostsUndone: number; errors: number };
}): void {
  if (stats?.currentSession) {
    statProcessed.textContent = stats.currentSession.processed.toString();
    statDeleted.textContent = stats.currentSession.deleted.toString();
    statReposts.textContent = stats.currentSession.repostsUndone.toString();
    statErrors.textContent = stats.currentSession.errors.toString();
  }
}

/**
 * Send message to background or content script
 */
function sendMessage(message: ExtensionMessage): Promise<MessageResponse | undefined> {
  return new Promise((resolve) => {
    // For START_CLEANER, STOP_CLEANER, PAUSE_CLEANER, RESUME_CLEANER, send directly to content script
    if (
      message.type === MessageType.START_CLEANER ||
      message.type === MessageType.STOP_CLEANER ||
      message.type === MessageType.PAUSE_CLEANER ||
      message.type === MessageType.RESUME_CLEANER
    ) {
      if (currentTabId) {
        chrome.tabs.sendMessage(currentTabId, message, (response) => {
          if (chrome.runtime.lastError) {
            console.error('Message error:', chrome.runtime.lastError);
            resolve(undefined);
          } else {
            resolve(response);
          }
        });
      } else {
        resolve(undefined);
      }
    } else {
      // For other messages, send to background
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Message error:', chrome.runtime.lastError);
          resolve(undefined);
        } else {
          resolve(response);
        }
      });
    }
  });
}

/**
 * Handle messages from background/content
 */
function handleMessage(
  message: ExtensionMessage,
  _sender: chrome.runtime.MessageSender,
  _sendResponse: (response: unknown) => void
): void {
  switch (message.type) {
    case MessageType.CLEANER_STATUS_UPDATE:
      if ('status' in message) {
        updateStatus(message.status);
      }
      break;

    case MessageType.PROGRESS_UPDATE:
      if ('progress' in message) {
        console.log('Progress update received:', message.progress);
        updateStats({
          currentSession: {
            processed: message.progress.processed,
            deleted: message.progress.deleted,
            repostsUndone: message.progress.repostsUndone,
            errors: message.progress.errors,
          },
        });
      }
      break;

    case MessageType.STATS_UPDATE:
      if ('stats' in message) {
        updateStats(message.stats);
      }
      break;
  }
}

/**
 * Start periodic updates
 */
function startPeriodicUpdates(): void {
  if (updateInterval) {
    clearInterval(updateInterval);
  }

  // Periodic status check - but don't overwrite active states with stale background state
  updateInterval = window.setInterval(() => {
    // Only check status if we're in IDLE or ERROR state
    // RUNNING/PAUSED states come from real-time CLEANER_STATUS_UPDATE messages
    if (currentStatus === CleanerStatus.IDLE || currentStatus === CleanerStatus.ERROR) {
      sendMessage({ type: MessageType.GET_STATE })
        .then((response) => {
          if (response?.success && response.data) {
            const state = response.data as { status: CleanerStatus };
            // Only update if still in IDLE/ERROR state (prevent race conditions)
            if (currentStatus === CleanerStatus.IDLE || currentStatus === CleanerStatus.ERROR) {
              updateStatus(state.status);
            }
          }
        })
        .catch(() => {
          // Ignore errors
        });
    }
  }, 3000); // Update every 3 seconds
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

