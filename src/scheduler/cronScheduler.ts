import cron from 'node-cron';
import { runNewsCycle } from './newsProcessor';
import { logger } from '../utils/logger';
import { CRON_SCHEDULE } from '../utils/config';

class CronScheduler {
  private task: cron.ScheduledTask | null = null;
  private running = false;

  start(): void {
    if (this.task) {
      logger.warn('Scheduler', 'Already started — ignoring duplicate start()');
      return;
    }

    logger.info('Scheduler', `Starting cron: "${CRON_SCHEDULE}"`);

    this.task = cron.schedule(CRON_SCHEDULE, async () => {
      if (this.running) {
        logger.warn('Scheduler', 'Previous cycle still running — skipping this tick');
        return;
      }

      this.running = true;
      try {
        await runNewsCycle();
      } finally {
        this.running = false;
      }
    });

    logger.info('Scheduler', 'Cron scheduler started');
  }

  stop(): void {
    if (this.task) {
      this.task.stop();
      this.task = null;
      logger.info('Scheduler', 'Cron scheduler stopped');
    }
  }

  // Run one cycle immediately (useful for startup / testing)
  async runNow(): Promise<void> {
    if (this.running) {
      logger.warn('Scheduler', 'Cycle already running — skipping runNow()');
      return;
    }
    this.running = true;
    try {
      await runNewsCycle();
    } finally {
      this.running = false;
    }
  }
}

export const cronScheduler = new CronScheduler();
