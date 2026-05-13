# 🤖 Discord AI News Bot

> Automated Discord news bot powered by Ollama LLM — fetches news from 12+ RSS sources, uses AI to summarize & translate to Thai, then posts beautiful embeds into categorized channels.

![Node.js](https://img.shields.io/badge/Node.js-20+-green?logo=node.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?logo=typescript)
![Discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?logo=discord)
![Ollama](https://img.shields.io/badge/Ollama-qwen3:8b-black)

---

## ✨ Features

| Feature | Description |
|---|---|
| 📡 **Multi-source RSS** | 12 sources across 8 categories (IT, AI, Stock, Economy, Disease, Oil, Gold, Lottery) |
| 🤖 **AI Summarization** | Summarizes in English + translates to natural Thai via local Ollama |
| 🏷️ **Auto-classification** | Detects category, generates tags, scores importance 1–10 |
| 🚨 **Breaking News** | Auto-flags high-importance (≥8/10) items as breaking news |
| ♻️ **Dedup Protection** | URL hashing prevents sending the same news twice |
| ⏰ **Scheduled Fetching** | Runs every 5 minutes via node-cron (configurable) |
| 💾 **JSON Storage** | No database needed — all state stored in `data/storage.json` |
| 🎨 **Beautiful Embeds** | Color-coded per category with thumbnails, tags, Thai date |

---

## 🗂️ Architecture

```
src/
├── index.ts                # Entry point & bootstrap
├── types/index.ts          # TypeScript type definitions
├── utils/
│   ├── config.ts           # RSS feeds, channel map, env validation
│   ├── logger.ts           # Structured colored logger
│   └── helpers.ts          # Hash, retry, truncate utilities
├── ai/
│   ├── prompts.ts          # Centralized AI prompt templates
│   └── ollamaService.ts    # Ollama API integration
├── rss/
│   └── rssFetcher.ts       # RSS feed fetcher (rss-parser)
├── discord/
│   ├── embedBuilder.ts     # Discord embed factory
│   └── discordService.ts   # Discord bot client
├── scheduler/
│   ├── newsProcessor.ts    # Core RSS→AI→Discord pipeline
│   └── cronScheduler.ts    # node-cron wrapper
└── storage/
    └── storageService.ts   # JSON file storage (dedup + sent log)
```

**Pipeline Flow:**
```
node-cron (every 5 min)
  → rssFetcher.fetchAll()     # Parallel RSS fetch
  → dedup filter              # URL hash check
  → ollamaService.analyze()   # AI: summary EN+TH, category, tags, score
  → discordService.sendNews() # Discord embed + button
  → storageService.record()   # Persist to storage.json
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- macOS / Linux
- [Ollama](https://ollama.com) installed
- Discord Bot Token

---

### 1. Clone & Install

```bash
git clone https://github.com/yourname/discord-ai-news-bot
cd discord-ai-news-bot
npm install
```

---

### 2. Ollama Setup

```bash
# Install Ollama (macOS)
brew install ollama

# Start Ollama service
ollama serve

# Pull the model (first time only, ~5GB)
ollama pull qwen3:8b

# Verify it works
ollama run qwen3:8b "Say hello in Thai"
```

---

### 3. Discord Bot Setup

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create **New Application** → **Bot** tab → **Reset Token** → copy token
3. Enable **Privileged Gateway Intents**: `Server Members`, `Message Content`
4. **OAuth2 → URL Generator**:
   - Scopes: `bot`
   - Bot Permissions: `Send Messages`, `Embed Links`, `Attach Files`, `Read Message History`
5. Copy the generated URL, open in browser, add bot to your server

**Create these channels in your Discord server:**
```
#ai-news
#it-news
#stock-news
#world-economy
#disease-news
#oil-news
#gold-news
#thai-lottery
```

Get your **Guild ID**: Right-click server name → Copy Server ID (Developer Mode must be on)

---

### 4. Environment Setup

```bash
cp .env.example .env
```

Edit `.env`:
```env
DISCORD_BOT_TOKEN=your_token_here
DISCORD_GUILD_ID=your_guild_id_here
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
FETCH_INTERVAL_MINUTES=5
```

---

### 5. Run

```bash
# Development (hot reload)
npm run dev

# Production build
npm run build
npm run start
```

---

### 🐳 Alternative: Run with Docker

Runs the bot + LibreTranslate (Thai translation) in containers. Ollama still runs on the host.

**Prerequisites:** Docker + Docker Compose

```bash
# 1. Copy and fill in your credentials
cp .env.example .env
# Edit .env: set DISCORD_BOT_TOKEN and DISCORD_GUILD_ID

# 2. Start everything (first run downloads LibreTranslate Thai model ~500MB)
docker compose up -d

# 3. Watch logs
docker compose logs -f bot
docker compose logs -f libretranslate

# 4. Stop
docker compose down

# 5. Stop and wipe all data / volumes
docker compose down -v
```

**Network topology inside Docker:**
```
Discord API  ←→  [bot container]  →  [libretranslate:5000]  (internal)
                        ↓
               host.docker.internal:11434  (Ollama on host)
```

> ⚠️ Ollama must still be running on the host (`ollama serve`) before starting Docker.

---

## 📋 Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Development with hot reload (ts-node-dev) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run start` | Run compiled production build |
| `npm run clean` | Remove `dist/` folder |

---

## ⚙️ Configuration

### RSS Feeds (`src/utils/config.ts`)

Add or remove feeds by editing `RSS_FEEDS`:

```ts
{
  name: 'My Custom Feed',
  url: 'https://example.com/rss.xml',
  category: 'IT',
  enabled: true,
  keywords: ['optional', 'filter'],   // optional keyword filter
}
```

### Channel Mapping

Edit `CHANNEL_CONFIG` to change which category posts to which channel:

```ts
{ category: 'AI', channelName: 'ai-announcements' }
```

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DISCORD_BOT_TOKEN` | required | Discord bot token |
| `DISCORD_GUILD_ID` | required | Discord server ID |
| `OLLAMA_URL` | `http://localhost:11434` | Ollama API URL |
| `OLLAMA_MODEL` | `qwen3:8b` | Model to use |
| `FETCH_INTERVAL_MINUTES` | `5` | How often to fetch news |
| `MAX_NEWS_PER_SOURCE` | `5` | Max items per RSS feed |
| `BREAKING_NEWS_THRESHOLD` | `8` | Importance score for breaking flag |
| `LOG_LEVEL` | `info` | `debug` / `info` / `warn` / `error` |
| `LOTTERY_RSS_URL` | — | Custom Thai Lottery RSS URL |
| `ENABLE_*` | `true` | Toggle categories (e.g. `ENABLE_AI=false`) |

---

## 📊 Discord Embed Preview

```
╔════════════════════════════════════════════╗
║  🤖  OpenAI Releases GPT-5                 ║
╠════════════════════════════════════════════╣
║  > OpenAI เปิดตัวโมเดล GPT-5 ที่มีความสาม  ║
║    ารถ multimodal ใหม่ สามารถประมวลผล...   ║
║                                            ║
║  📝 EN: OpenAI launches GPT-5 with...      ║
╠════════════════════════════════════════════╣
║  📊 ความสำคัญ  │ 📡 แหล่งข่าว │ 🗓️ วันที่  ║
║  🔴 สำคัญมาก  │  OpenAI Blog │ 1 ม.ค. 68  ║
╠════════════════════════════════════════════╣
║  🏷️  `gpt-5` `openai` `llm` `ai` `model`  ║
╠════════════════════════════════════════════╣
║  [📖 อ่านเพิ่มเติม]                         ║
╚════════════════════════════════════════════╝
```

---

## 🛑 Troubleshooting

**Ollama not responding:**
```bash
ollama serve          # Start the service
ollama list           # Check available models
ollama pull qwen3:8b  # Pull if missing
```

**Discord channel not found:**
- Make sure channel names match exactly (lowercase, no spaces → use `-`)
- Bot must have `Send Messages` + `Embed Links` permissions in those channels

**No news appearing:**
- Check `LOG_LEVEL=debug` for detailed output
- Some RSS feeds may be blocked in your region — test with `curl <feed_url>`
- Run once manually: `npm run dev` and watch the logs

---

## 📁 Data Files

```
data/
└── storage.json    # All bot state: sent log + dedup cache
```

Reset bot state:
```bash
echo '{"sentNews":[],"cache":[],"lastFetchAt":null}' > data/storage.json
```

---

## 🏗️ Built With

- [discord.js v14](https://discord.js.org) — Discord API client
- [rss-parser](https://github.com/rbren/rss-parser) — RSS feed parsing
- [Ollama](https://ollama.com) — Local LLM runtime
- [node-cron](https://github.com/node-cron/node-cron) — Task scheduling
- [fs-extra](https://github.com/jprichardson/node-fs-extra) — File system utilities
- [axios](https://axios-http.com) — HTTP client
- TypeScript 5.5 strict mode

---

## 📜 License

MIT
