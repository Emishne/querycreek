// lib/logger.js - Universal Logger for Client & Server
// Simplified, secure implementation (no window storage, console-based)

class Logger {
  constructor() {
    this.isServer = typeof window === 'undefined';
    this.isProduction = process.env.NODE_ENV === 'production';
  }

  formatMessage(level, message, data) {
    return {
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      message,
      data,
      environment: this.isServer ? 'server' : 'client',
    };
  }

  log(level, message, data = null) {
    const logEntry = this.formatMessage(level, message, data);
    
    // Always log to console (both dev & prod)
    // Vercel captures console logs automatically in production
    this.logToConsole(logEntry, level);
  }

  logToConsole(logEntry, level) {
    if (this.isProduction) {
      // Production: Clean, structured format for log aggregation
      // Format: [timestamp] [environment] message data
      // eslint-disable-next-line no-console
      console[level](
        `[${logEntry.timestamp}] [${logEntry.environment.toUpperCase()}] ${logEntry.message}`,
        logEntry.data || ''
      );
    } else {
      // Development: Pretty formatting with emojis for easy scanning
      const emoji = this.getEmoji(level);
      const env = this.isServer ? '🖥️  [SERVER]' : '🌐 [CLIENT]';
      // eslint-disable-next-line no-console
      console[level](`${emoji} ${env} ${logEntry.message}`, logEntry.data || '');
    }
  }

  getEmoji(level) {
    const emojis = {
      error: '🔴',
      warn: '🟡',
      info: '🔵',
      debug: '🟣',
    };
    return emojis[level] || '⚪';
  }

  // Public API methods
  info(message, data = null) {
    this.log('info', message, data);
  }

  warn(message, data = null) {
    this.log('warn', message, data);
  }

  error(message, data = null) {
    this.log('error', message, data);
  }

  debug(message, data = null) {
    // Only log debug messages in development
    if (!this.isProduction) {
      this.log('debug', message, data);
    }
  }
}

export const logger = new Logger();
export default logger;
