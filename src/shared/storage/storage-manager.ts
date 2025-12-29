import { StorageKeys } from './storage-keys';

/**
 * Storage Manager - Abstraction layer for chrome.storage
 */
export class StorageManager {
  /**
   * Get a value from storage
   */
  static async get<T>(key: string): Promise<T | null> {
    try {
      const result = await chrome.storage.local.get(key);
      return result[key] ?? null;
    } catch (error) {
      console.error(`Error getting storage key ${key}:`, error);
      return null;
    }
  }

  /**
   * Set a value in storage
   */
  static async set(key: string, value: unknown): Promise<boolean> {
    try {
      await chrome.storage.local.set({ [key]: value });
      return true;
    } catch (error) {
      console.error(`Error setting storage key ${key}:`, error);
      return false;
    }
  }

  /**
   * Remove a value from storage
   */
  static async remove(key: string): Promise<boolean> {
    try {
      await chrome.storage.local.remove(key);
      return true;
    } catch (error) {
      console.error(`Error removing storage key ${key}:`, error);
      return false;
    }
  }

  /**
   * Get multiple values from storage
   */
  static async getMany<T extends Record<string, unknown>>(
    keys: string[]
  ): Promise<Partial<T>> {
    try {
      return (await chrome.storage.local.get(keys)) as Partial<T>;
    } catch (error) {
      console.error('Error getting multiple storage keys:', error);
      return {} as Partial<T>;
    }
  }

  /**
   * Set multiple values in storage
   */
  static async setMany(items: Record<string, unknown>): Promise<boolean> {
    try {
      await chrome.storage.local.set(items);
      return true;
    } catch (error) {
      console.error('Error setting multiple storage keys:', error);
      return false;
    }
  }

  /**
   * Clear all storage
   */
  static async clear(): Promise<boolean> {
    try {
      await chrome.storage.local.clear();
      return true;
    } catch (error) {
      console.error('Error clearing storage:', error);
      return false;
    }
  }

  /**
   * Get all stored values
   */
  static async getAll<T extends Record<string, unknown>>(): Promise<T> {
    try {
      return (await chrome.storage.local.get(null)) as T;
    } catch (error) {
      console.error('Error getting all storage:', error);
      return {} as T;
    }
  }

  /**
   * Listen to storage changes
   */
  static addListener(
    callback: (changes: Record<string, chrome.storage.StorageChange>) => void
  ): void {
    chrome.storage.onChanged.addListener(callback);
  }

  /**
   * Remove storage change listener
   */
  static removeListener(
    callback: (changes: Record<string, chrome.storage.StorageChange>) => void
  ): void {
    chrome.storage.onChanged.removeListener(callback);
  }
}

