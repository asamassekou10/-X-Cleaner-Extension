/**
 * Options Page Controller
 */

import { MessageType, UpdateConfigMessage } from '../shared/types/messages';
import { CleanerConfig } from '../shared/types/config';
import { defaultConfig } from '../shared/config/default-config';

// UI Elements
const scrollDelay = document.getElementById('scrollDelay') as HTMLInputElement;
const clickDelay = document.getElementById('clickDelay') as HTMLInputElement;
const confirmationDelay = document.getElementById('confirmationDelay') as HTMLInputElement;
const betweenActionsDelay = document.getElementById('betweenActionsDelay') as HTMLInputElement;
const maxTweetsPerSession = document.getElementById('maxTweetsPerSession') as HTMLInputElement;
const pauseAfterErrors = document.getElementById('pauseAfterErrors') as HTMLInputElement;
const autoScroll = document.getElementById('autoScroll') as HTMLInputElement;
const removeFromDOM = document.getElementById('removeFromDOM') as HTMLInputElement;
const showVisualFeedback = document.getElementById('showVisualFeedback') as HTMLInputElement;
const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement;
const resetBtn = document.getElementById('resetBtn') as HTMLButtonElement;

/**
 * Initialize options page
 */
async function init(): Promise<void> {
  // Load current config
  await loadConfig();

  // Setup event listeners
  saveBtn.addEventListener('click', handleSave);
  resetBtn.addEventListener('click', handleReset);
}

/**
 * Load configuration from storage
 */
async function loadConfig(): Promise<void> {
  try {
    const response = await sendMessage({ type: MessageType.GET_CONFIG });
    if (response?.success && response.data) {
      const config = response.data as CleanerConfig;
      populateForm(config);
    } else {
      populateForm(defaultConfig);
    }
  } catch (error) {
    console.error('Error loading config:', error);
    populateForm(defaultConfig);
  }
}

/**
 * Populate form with config values
 */
function populateForm(config: CleanerConfig): void {
  scrollDelay.value = config.delays.scroll.toString();
  clickDelay.value = config.delays.click.toString();
  confirmationDelay.value = config.delays.confirmation.toString();
  betweenActionsDelay.value = config.delays.betweenActions.toString();
  maxTweetsPerSession.value =
    config.limits.maxTweetsPerSession === null ? '0' : config.limits.maxTweetsPerSession.toString();
  pauseAfterErrors.value = config.limits.pauseAfterErrors.toString();
  autoScroll.checked = config.behavior.autoScroll;
  removeFromDOM.checked = config.behavior.removeFromDOM;
  showVisualFeedback.checked = config.behavior.showVisualFeedback;
}

/**
 * Get config from form
 */
function getConfigFromForm(): Partial<CleanerConfig> {
  return {
    delays: {
      scroll: parseInt(scrollDelay.value, 10) || defaultConfig.delays.scroll,
      click: parseInt(clickDelay.value, 10) || defaultConfig.delays.click,
      confirmation:
        parseInt(confirmationDelay.value, 10) || defaultConfig.delays.confirmation,
      betweenActions:
        parseInt(betweenActionsDelay.value, 10) || defaultConfig.delays.betweenActions,
      menuOpen: defaultConfig.delays.menuOpen,
    },
    limits: {
      maxTweetsPerSession:
        parseInt(maxTweetsPerSession.value, 10) === 0
          ? null
          : parseInt(maxTweetsPerSession.value, 10) || null,
      pauseAfterErrors:
        parseInt(pauseAfterErrors.value, 10) || defaultConfig.limits.pauseAfterErrors,
      maxConcurrentTabs: defaultConfig.limits.maxConcurrentTabs,
    },
    behavior: {
      autoScroll: autoScroll.checked,
      removeFromDOM: removeFromDOM.checked,
      showVisualFeedback: showVisualFeedback.checked,
      confirmBeforeDelete: defaultConfig.behavior.confirmBeforeDelete,
    },
  };
}

/**
 * Handle save button click
 */
async function handleSave(): Promise<void> {
  try {
    const config = getConfigFromForm();
    const message: UpdateConfigMessage = {
      type: MessageType.UPDATE_CONFIG,
      config,
    };

    const response = await sendMessage(message);
    if (response?.success) {
      showMessage('Settings saved successfully!', 'success');
    } else {
      showMessage(`Failed to save: ${response?.error || 'Unknown error'}`, 'error');
    }
  } catch (error) {
    console.error('Error saving config:', error);
    showMessage('Failed to save settings. Please try again.', 'error');
  }
}

/**
 * Handle reset button click
 */
function handleReset(): void {
  if (confirm('Are you sure you want to reset all settings to defaults?')) {
    populateForm(defaultConfig);
    showMessage('Settings reset to defaults. Click "Save Settings" to apply.', 'info');
  }
}

/**
 * Show message to user
 */
function showMessage(message: string, type: 'success' | 'error' | 'info'): void {
  // Simple alert for now - could be enhanced with a toast notification
  alert(message);
}

/**
 * Send message to background
 */
function sendMessage(message: unknown): Promise<{ success: boolean; data?: unknown; error?: string } | undefined> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        console.error('Message error:', chrome.runtime.lastError);
        resolve(undefined);
      } else {
        resolve(response);
      }
    });
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}



