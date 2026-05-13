// SKILL-011: Singleton StorageService — all persistent state goes through here
import fse from 'fs-extra';
import path from 'path';
import { STORAGE_FILE } from '../utils/config';
import { logger } from '../utils/logger';
import type { StorageData, SentRecord, NewsCategory } from '../types/index';

const DEFAULT_DATA: StorageData = {
  seenIds: [],
  sentItems: [],
  lastRunAt: null,
  stats: {
    totalFetched: 0,
    totalSent: 0,
    totalSkipped: 0,
    totalErrors: 0,
  },
};

class StorageService {
  private data: StorageData = { ...DEFAULT_DATA, stats: { ...DEFAULT_DATA.stats } };
  private initialized = false;
  private readonly filePath: string;

  constructor() {
    this.filePath = path.resolve(STORAGE_FILE);
  }

  async init(): Promise<void> {
    await fse.ensureDir(path.dirname(this.filePath));

    if (await fse.pathExists(this.filePath)) {
      try {
        const raw = await fse.readJson(this.filePath) as Partial<StorageData>;
        this.data = {
          seenIds: raw.seenIds ?? [],
          sentItems: raw.sentItems ?? [],
          lastRunAt: raw.lastRunAt ?? null,
          stats: { ...DEFAULT_DATA.stats, ...(raw.stats ?? {}) },
        };
        logger.info('Storage', `Loaded ${this.data.seenIds.length} seen IDs from disk`);
      } catch (err) {
        logger.error('Storage', 'Failed to load storage file — starting fresh', err);
        this.data = { ...DEFAULT_DATA, stats: { ...DEFAULT_DATA.stats } };
      }
    } else {
      await this.flush();
      logger.info('Storage', `Created new storage file at ${this.filePath}`);
    }

    this.initialized = true;
  }

  private assertInit(): void {
    if (!this.initialized) throw new Error('StorageService.init() must be called first');
  }

  isSeen(id: string): boolean {
    this.assertInit();
    return this.data.seenIds.includes(id);
  }

  markSeen(id: string): void {
    this.assertInit();
    if (!this.data.seenIds.includes(id)) {
      this.data.seenIds.push(id);
    }
  }

  async recordSent(record: SentRecord): Promise<void> {
    this.assertInit();
    this.data.sentItems.push(record);
    this.data.stats.totalSent++;
    await this.flush();
  }

  async updateLastRun(): Promise<void> {
    this.assertInit();
    this.data.lastRunAt = new Date().toISOString();
    await this.flush();
  }

  async incrementStat(key: keyof StorageData['stats'], amount = 1): Promise<void> {
    this.assertInit();
    this.data.stats[key] += amount;
    await this.flush();
  }

  getStats(): StorageData['stats'] {
    this.assertInit();
    return { ...this.data.stats };
  }

  getLastRunAt(): string | null {
    this.assertInit();
    return this.data.lastRunAt;
  }

  getSentItems(category?: NewsCategory): SentRecord[] {
    this.assertInit();
    if (category) {
      return this.data.sentItems.filter((r) => r.category === category);
    }
    return [...this.data.sentItems];
  }

  private async flush(): Promise<void> {
    try {
      await fse.writeJson(this.filePath, this.data, { spaces: 2 });
    } catch (err) {
      logger.error('Storage', 'Failed to write storage to disk', err);
    }
  }
}

export const storageService = new StorageService();
