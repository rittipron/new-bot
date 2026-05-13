import type { LogLevel } from '../types/index';

// ANSI color codes
const COLORS = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
} as const;

const LEVEL_COLORS: Record<LogLevel, string> = {
  debug: COLORS.dim,
  info: COLORS.cyan,
  warn: COLORS.yellow,
  error: COLORS.red,
};

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

class Logger {
  private level: LogLevel;

  constructor() {
    const envLevel = (process.env['LOG_LEVEL'] ?? 'info').toLowerCase();
    this.level = (Object.keys(LEVEL_ORDER).includes(envLevel) ? envLevel : 'info') as LogLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    return LEVEL_ORDER[level] >= LEVEL_ORDER[this.level];
  }

  private format(level: LogLevel, context: string, message: string): string {
    const ts = new Date().toISOString();
    const color = LEVEL_COLORS[level];
    const lvl = level.toUpperCase().padEnd(5);
    return `${COLORS.dim}${ts}${COLORS.reset} ${color}${lvl}${COLORS.reset} ${COLORS.blue}[${context}]${COLORS.reset} ${message}`;
  }

  debug(context: string, message: string, meta?: unknown): void {
    if (!this.shouldLog('debug')) return;
    const line = this.format('debug', context, message);
    if (meta !== undefined) {
      console.debug(line, meta);
    } else {
      console.debug(line);
    }
  }

  info(context: string, message: string, meta?: unknown): void {
    if (!this.shouldLog('info')) return;
    const line = this.format('info', context, message);
    if (meta !== undefined) {
      console.info(line, meta);
    } else {
      console.info(line);
    }
  }

  warn(context: string, message: string, meta?: unknown): void {
    if (!this.shouldLog('warn')) return;
    const line = this.format('warn', context, message);
    if (meta !== undefined) {
      console.warn(line, meta);
    } else {
      console.warn(line);
    }
  }

  error(context: string, message: string, meta?: unknown): void {
    if (!this.shouldLog('error')) return;
    const line = this.format('error', context, message);
    if (meta !== undefined) {
      console.error(line, meta);
    } else {
      console.error(line);
    }
  }
}

export const logger = new Logger();
