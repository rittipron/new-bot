// SKILL-009: Graceful Shutdown Pattern
import 'dotenv/config';
import { storageService } from './storage/storageService';
import { discordService } from './discord/discordService';
import { cronScheduler } from './scheduler/cronScheduler';
import { buildStartupEmbed } from './discord/embedBuilder';
import { RSS_FEEDS, CRON_SCHEDULE } from './utils/config';
import { logger } from './utils/logger';

// SKILL-009: Clean shutdown — stop scheduler, disconnect Discord, then exit
async function shutdown(signal: string): Promise<void> {
  logger.warn('App', `Received ${signal} — shutting down gracefully`);
  cronScheduler.stop();
  await discordService.disconnect();
  process.exit(0);
}

process.on('SIGINT',  () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error('App', 'Unhandled rejection', reason);
});

process.on('uncaughtException', (err) => {
  logger.error('App', 'Uncaught exception — shutting down', err);
  process.exit(1);
});

async function bootstrap(): Promise<void> {
  logger.info('App', '=== AI Discord News Bot starting ===');

  // RULE-009 / SKILL-011: init storage first — all other services depend on it
  await storageService.init();
  logger.info('App', 'Storage initialized');

  // Connect to Discord and build channel map
  await discordService.connect();
  logger.info('App', 'Discord connected');

  // Notify all channels that the bot is live
  const activeFeeds = RSS_FEEDS.filter((f) => f.enabled).length;
  await discordService.broadcastStartup(buildStartupEmbed(activeFeeds, CRON_SCHEDULE));

  // Run one immediate cycle on startup so we don't wait for first cron tick
  logger.info('App', 'Running initial news cycle...');
  await cronScheduler.runNow();

  // Start cron scheduler for subsequent cycles
  cronScheduler.start();

  const stats = storageService.getStats();
  logger.info('App', `Bot is live | stats: ${JSON.stringify(stats)}`);
}

bootstrap().catch((err) => {
  logger.error('App', 'Fatal startup error', err);
  process.exit(1);
});
