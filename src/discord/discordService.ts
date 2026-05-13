// RULE-011: Discord-only logic lives here — no AI or RSS logic
import {
  Client,
  GatewayIntentBits,
  TextChannel,
  type APIEmbed,
} from 'discord.js';
import { DISCORD_BOT_TOKEN, DISCORD_GUILD_ID, CHANNEL_NAMES } from '../utils/config';
import { withRetry } from '../utils/helpers';
import { logger } from '../utils/logger';
import { getCategoryMeta } from './embedBuilder';
import type { NewsCategory, ChannelMap } from '../types/index';

class DiscordService {
  private client: Client;
  private channelMap: ChannelMap = {};
  private ready = false;

  constructor() {
    this.client = new Client({ intents: [GatewayIntentBits.Guilds] });
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client.once('clientReady', async (client) => {
        logger.info('Discord', `Logged in as ${client.user.tag}`);
        try {
          await this.buildChannelMap();
          this.ready = true;
          resolve();
        } catch (err) {
          reject(err);
        }
      });

      this.client.on('error', (err) => {
        logger.error('Discord', 'Client error', err);
      });

      this.client.login(DISCORD_BOT_TOKEN).catch(reject);
    });
  }

  async disconnect(): Promise<void> {
    this.ready = false;
    this.client.destroy();
    logger.info('Discord', 'Client disconnected');
  }

  // Build a map of category -> channel ID by matching channel names in the guild
  private async buildChannelMap(): Promise<void> {
    const guild = await this.client.guilds.fetch(DISCORD_GUILD_ID).catch(() => {
      throw new Error(
        `Guild not found (ID: ${DISCORD_GUILD_ID}). ` +
        `Check: (1) DISCORD_GUILD_ID in .env is correct, ` +
        `(2) bot has been invited to the server via OAuth2 with "bot" scope.`,
      );
    });
    const channels = await guild.channels.fetch();

    const categories = Object.keys(CHANNEL_NAMES) as NewsCategory[];

    for (const category of categories) {
      const targetName = CHANNEL_NAMES[category];
      const channel = channels.find(
        (ch) => ch?.type === 0 && ch.name === targetName, // type 0 = GUILD_TEXT
      );

      if (channel) {
        this.channelMap[category] = channel.id;
        logger.debug('Discord', `Mapped ${category} → #${targetName} (${channel.id})`);
      } else {
        logger.warn('Discord', `Channel not found: #${targetName} (category: ${category})`);
      }
    }
  }

  async sendEmbed(category: NewsCategory, embed: APIEmbed, isBreaking = false): Promise<string | null> {
    if (!this.ready) {
      logger.error('Discord', 'Cannot send — client not ready');
      return null;
    }

    const channelId = this.channelMap[category];
    if (!channelId) {
      logger.warn('Discord', `No channel mapped for category: ${category}`);
      return null;
    }

    try {
      const channel = await this.client.channels.fetch(channelId);
      if (!(channel instanceof TextChannel)) {
        logger.warn('Discord', `Channel ${channelId} is not a TextChannel`);
        return null;
      }

      const meta = getCategoryMeta(category);
      const content = isBreaking ? `@here 🚨 **BREAKING NEWS** ${meta.emoji}` : undefined;

      const message = await withRetry(
        () => channel.send({ content, embeds: [embed] }),
        3,
        2_000,
        'Discord-send',
      );

      logger.info('Discord', `Sent to #${channel.name}: ${embed.title ?? 'untitled'}`);
      return message.id;
    } catch (err) {
      logger.error('Discord', `Failed to send embed to channel ${channelId}`, err);
      return null;
    }
  }

  // RULE-007: allSettled — one channel failing must not block the rest
  async broadcastStartup(embed: APIEmbed): Promise<void> {
    const entries = Object.entries(this.channelMap);
    await Promise.allSettled(
      entries.map(async ([category, channelId]) => {
        try {
          const channel = await this.client.channels.fetch(channelId);
          if (channel instanceof TextChannel) {
            await channel.send({ embeds: [embed] });
            logger.debug('Discord', `Startup notice sent to #${channel.name} [${category}]`);
          }
        } catch (err) {
          logger.warn('Discord', `Startup broadcast failed for channel ${channelId}`, err);
        }
      }),
    );
    logger.info('Discord', `Startup broadcast sent to ${entries.length} channels`);
  }

  getChannelMap(): ChannelMap {
    return { ...this.channelMap };
  }

  isReady(): boolean {
    return this.ready;
  }
}

export const discordService = new DiscordService();
