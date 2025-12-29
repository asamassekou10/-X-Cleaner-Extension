/**
 * Logger utility for consistent logging across the extension
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LoggerConfig {
  enabled: boolean;
  level: LogLevel;
  console: boolean;
}

const defaultConfig: LoggerConfig = {
  enabled: true,
  level: LogLevel.INFO,
  console: true,
};

class Logger {
  private config: LoggerConfig = defaultConfig;

  configure(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  private shouldLog(level: LogLevel): boolean {
    return this.config.enabled && level >= this.config.level;
  }

  private formatMessage(level: string, message: string, ...args: unknown[]): string {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level}]`;
    if (args.length > 0) {
      return `${prefix} ${message} ${JSON.stringify(args)}`;
    }
    return `${prefix} ${message}`;
  }

  debug(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      const formatted = this.formatMessage('DEBUG', message, ...args);
      if (this.config.console) {
        console.debug(formatted);
      }
    }
  }

  info(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.INFO)) {
      const formatted = this.formatMessage('INFO', message, ...args);
      if (this.config.console) {
        console.log(formatted);
      }
    }
  }

  warn(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.WARN)) {
      const formatted = this.formatMessage('WARN', message, ...args);
      if (this.config.console) {
        console.warn(formatted);
      }
    }
  }

  error(message: string, error?: Error | unknown, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      const formatted = this.formatMessage('ERROR', message, ...args);
      if (this.config.console) {
        console.error(formatted, error);
      }
    }
  }
}

// Export singleton instance
export const logger = new Logger();



