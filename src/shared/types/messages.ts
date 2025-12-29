/**
 * Message types for inter-component communication
 */

import { CleanerStatus, CleanerStats } from './state';
import { CleanerConfig } from './config';

export enum MessageType {
  // Cleaner control
  START_CLEANER = 'START_CLEANER',
  STOP_CLEANER = 'STOP_CLEANER',
  PAUSE_CLEANER = 'PAUSE_CLEANER',
  RESUME_CLEANER = 'RESUME_CLEANER',

  // Status updates
  CLEANER_STATUS_UPDATE = 'CLEANER_STATUS_UPDATE',
  PROGRESS_UPDATE = 'PROGRESS_UPDATE',
  STATS_UPDATE = 'STATS_UPDATE',
  ERROR_OCCURRED = 'ERROR_OCCURRED',

  // Configuration
  GET_CONFIG = 'GET_CONFIG',
  UPDATE_CONFIG = 'UPDATE_CONFIG',

  // State
  GET_STATE = 'GET_STATE',
}

export interface BaseMessage {
  type: MessageType;
  timestamp?: number;
}

export interface StartCleanerMessage extends BaseMessage {
  type: MessageType.START_CLEANER;
  tabId: number;
}

export interface StopCleanerMessage extends BaseMessage {
  type: MessageType.STOP_CLEANER;
  tabId: number;
}

export interface PauseCleanerMessage extends BaseMessage {
  type: MessageType.PAUSE_CLEANER;
  tabId: number;
}

export interface ResumeCleanerMessage extends BaseMessage {
  type: MessageType.RESUME_CLEANER;
  tabId: number;
}

export interface CleanerStatusUpdateMessage extends BaseMessage {
  type: MessageType.CLEANER_STATUS_UPDATE;
  status: CleanerStatus;
  tabId: number;
}

export interface ProgressUpdateMessage extends BaseMessage {
  type: MessageType.PROGRESS_UPDATE;
  progress: {
    processed: number;
    deleted: number;
    repostsUndone: number;
    errors: number;
  };
  tabId: number;
}

export interface StatsUpdateMessage extends BaseMessage {
  type: MessageType.STATS_UPDATE;
  stats: CleanerStats;
}

export interface ErrorMessage extends BaseMessage {
  type: MessageType.ERROR_OCCURRED;
  error: {
    message: string;
    code?: string;
    details?: unknown;
  };
  tabId: number;
}

export interface GetConfigMessage extends BaseMessage {
  type: MessageType.GET_CONFIG;
}

export interface UpdateConfigMessage extends BaseMessage {
  type: MessageType.UPDATE_CONFIG;
  config: Partial<CleanerConfig>;
}

export interface GetStateMessage extends BaseMessage {
  type: MessageType.GET_STATE;
}

export type ExtensionMessage =
  | StartCleanerMessage
  | StopCleanerMessage
  | PauseCleanerMessage
  | ResumeCleanerMessage
  | CleanerStatusUpdateMessage
  | ProgressUpdateMessage
  | StatsUpdateMessage
  | ErrorMessage
  | GetConfigMessage
  | UpdateConfigMessage
  | GetStateMessage;

export interface MessageResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

