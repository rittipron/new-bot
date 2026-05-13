# AI Discord News Bot — คู่มือภาษาไทย

> บอท Discord อัตโนมัติที่ดึงข่าวจาก RSS หลายแหล่ง  
> ใช้ AI (Ollama) สรุปข่าว แปลเป็นภาษาไทย และส่งเข้าช่องที่กำหนดใน Discord

---

## โปรเจกต์นี้ทำอะไร?

| ฟีเจอร์ | รายละเอียด |
|---|---|
| ดึงข่าวอัตโนมัติ | ดึงข่าวจาก RSS 12 แหล่ง ทุก 5 นาที |
| สรุปข่าว (AI) | ใช้ Ollama + qwen3:8b สรุปข่าวเป็นภาษาอังกฤษและไทย |
| จัดหมวดหมู่อัตโนมัติ | AI จัดหมวด: IT, AI, STOCK, ECONOMY, DISEASE, OIL, GOLD, LOTTERY |
| ส่ง Discord Embed | ส่งข่าวพร้อม embed สีสันสวยงามตามหมวดหมู่เข้าช่องที่ถูกต้อง |
| ตรวจจับข่าวด่วน | ถ้า AI ให้คะแนนความสำคัญ ≥ 8 จะส่งเป็น BREAKING NEWS พร้อม @here |
| กรองซ้ำ | ใช้ SHA-256 hash ของ URL ป้องกันส่งข่าวเดิมซ้ำ |
| Keyword Alert | ตรวจจับคำสำคัญ เช่น "AI", "crisis", "breakthrough" |
| บันทึกสถิติ | เก็บ log จำนวนข่าวที่ส่ง, ข้ามแล้ว, เกิดข้อผิดพลาด |

---

## แหล่งข่าว RSS ที่รองรับ

| หมวด | แหล่ง |
|---|---|
| IT | TechCrunch, The Verge, Ars Technica |
| AI | OpenAI Blog, Hugging Face, Google AI Blog |
| STOCK | Reuters Business |
| ECONOMY | CNBC Markets |
| DISEASE | WHO, CDC |
| OIL | OilPrice.com |
| GOLD | Kitco |
| LOTTERY | กำหนดได้เอง (placeholder) |

---

## โครงสร้างโปรเจกต์

```
news-bot/
├── src/
│   ├── ai/
│   │   ├── prompts.ts          ← template prompt สำหรับ Ollama
│   │   └── ollamaService.ts    ← เรียก Ollama API + fallback chain
│   ├── discord/
│   │   ├── embedBuilder.ts     ← สร้าง Discord embed
│   │   └── discordService.ts   ← เชื่อมต่อ Discord + ส่งข้อความ
│   ├── rss/
│   │   └── rssFetcher.ts       ← ดึง RSS จากทุกแหล่ง
│   ├── scheduler/
│   │   ├── newsProcessor.ts    ← pipeline หลัก: RSS → AI → Discord
│   │   └── cronScheduler.ts    ← ตั้งเวลา cron ทุก 5 นาที
│   ├── storage/
│   │   └── storageService.ts   ← บันทึก/อ่านข้อมูล JSON
│   ├── types/
│   │   └── index.ts            ← TypeScript interface ทั้งหมด
│   ├── utils/
│   │   ├── config.ts           ← อ่าน .env และตั้งค่าทั้งหมด
│   │   ├── logger.ts           ← logger มีสี + timestamp
│   │   └── helpers.ts          ← hashUrl, withRetry, truncate, ...
│   └── index.ts                ← จุดเริ่มต้นโปรแกรม
├── data/
│   └── storage.json            ← ไฟล์เก็บข้อมูล (สร้างอัตโนมัติ)
├── .env.example                ← ตัวอย่าง environment variables
├── package.json
└── tsconfig.json
```

---

## ติดตั้งและรัน

### 1. ติดตั้ง Node.js (เวอร์ชัน 20 ขึ้นไป)

```bash
node -v   # ต้องได้ v20 ขึ้นไป
```

### 2. ติดตั้ง Ollama และโมเดล

```bash
# ติดตั้ง Ollama จาก https://ollama.com
# จากนั้นดึงโมเดล qwen3:8b
ollama pull qwen3:8b

# ทดสอบว่า Ollama ทำงานได้
ollama run qwen3:8b "สวัสดี"
```

### 3. สร้าง Discord Bot

1. ไปที่ [Discord Developer Portal](https://discord.com/developers/applications)
2. สร้าง **New Application** → ตั้งชื่อ
3. ไปที่ **Bot** → คลิก **Reset Token** → คัดลอก Token
4. เปิด **Privileged Gateway Intents**: Server Members Intent, Message Content Intent
5. ไปที่ **OAuth2 → URL Generator**:
   - Scopes: `bot`
   - Bot Permissions: `Send Messages`, `Embed Links`, `View Channels`, `Mention Everyone`
6. คัดลอก URL แล้วเปิดในเบราว์เซอร์เพื่อเพิ่มบอทเข้า Server

### 4. สร้าง Channels ใน Discord Server

สร้าง Text Channel ตามชื่อเหล่านี้ใน Server:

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

### 5. คัดลอกและแก้ไข .env

```bash
cp .env.example .env
```

เปิดไฟล์ `.env` แล้วแก้ไขค่าต่อไปนี้:

```env
DISCORD_BOT_TOKEN=ใส่ token ของบอทที่คัดลอกมา
DISCORD_GUILD_ID=ใส่ Server ID (คลิกขวาที่ชื่อ Server → Copy Server ID)
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
```

### 6. ติดตั้ง dependencies และรัน

```bash
# ติดตั้ง packages
npm install

# รันในโหมด development
npm run dev

# หรือ build แล้วรัน production
npm run build
npm start
```

---

### 🐳 หรือรันผ่าน Docker (แนะนำสำหรับ Production)

รันบอท + LibreTranslate (แปลภาษาไทย) ใน Container อัตโนมัติ  
Ollama ยังคงรันบนเครื่อง host ตามเดิม

**สิ่งที่ต้องมี:** Docker + Docker Compose

```bash
# 1. คัดลอก .env และกรอก token
cp .env.example .env
# แก้ไข .env: ใส่ DISCORD_BOT_TOKEN และ DISCORD_GUILD_ID

# 2. เปิดใช้งานทั้งหมด (รอบแรกจะ download Thai model ~500MB)
docker compose up -d

# 3. ดู log แบบ real-time
docker compose logs -f bot
docker compose logs -f libretranslate

# 4. ปิด
docker compose down

# 5. ปิดและลบข้อมูลทั้งหมด
docker compose down -v
```

**การทำงานภายใน Docker:**
```
Discord API  ←→  [bot container]  →  [libretranslate:5000]  (ภายใน Docker)
                        ↓
               host.docker.internal:11434  (Ollama บนเครื่อง host)
```

> ⚠️ ต้องรัน Ollama บนเครื่องก่อนเสมอ (`ollama serve`) ก่อนที่จะ `docker compose up`

**คำสั่งที่ใช้บ่อย:**

| คำสั่ง | คำอธิบาย |
|---|---|
| `docker compose up -d` | เปิดทุก service ใน background |
| `docker compose down` | ปิดทุก service |
| `docker compose logs -f bot` | ดู log ของบอท |
| `docker compose restart bot` | restart เฉพาะบอท |
| `docker compose pull` | อัปเดต image ล่าสุด |
| `docker compose build --no-cache` | build image บอทใหม่ทั้งหมด |

---

## วิธีแก้ไขและปรับแต่ง

### เพิ่ม / เปลี่ยน RSS Feed

แก้ไขที่ [src/utils/config.ts](src/utils/config.ts) ในส่วน `RSS_FEEDS`:

```typescript
{ name: 'ชื่อแหล่งข่าว', url: 'https://...feed.xml', category: 'IT', enabled: true },
```

- `category` ต้องเป็น: `IT | AI | STOCK | ECONOMY | DISEASE | OIL | GOLD | LOTTERY`
- ตั้ง `enabled: false` เพื่อปิดแหล่งข่าวชั่วคราว

---

### เปลี่ยนความถี่การดึงข่าว

ใน `.env` แก้ค่า `CRON_SCHEDULE`:

```env
CRON_SCHEDULE=*/5 * * * *   # ทุก 5 นาที (ค่าเริ่มต้น)
CRON_SCHEDULE=*/10 * * * *  # ทุก 10 นาที
CRON_SCHEDULE=0 * * * *     # ทุกชั่วโมง
```

---

### เปลี่ยนโมเดล AI

ใน `.env`:

```env
OLLAMA_MODEL=llama3.2        # เปลี่ยนเป็น llama3.2
OLLAMA_MODEL=gemma3:12b      # หรือโมเดลอื่นที่ติดตั้งใน Ollama
```

---

### เปลี่ยน Prompt ของ AI

แก้ไขที่ [src/ai/prompts.ts](src/ai/prompts.ts):

- `buildAnalysisPrompt()` — prompt หลัก (สรุป + แปล + จัดหมวด + tag + score)
- `buildSummaryPrompt()` — fallback สรุปอย่างเดียว
- `buildTranslationPrompt()` — fallback แปลภาษา

> **หมายเหตุ:** หากแก้ไข prompt ต้องอัปเดต `SKILLS.md` ด้วย (ตาม RULE-015)

---

### ปรับ Breaking News

ใน `.env`:

```env
# ข่าวจะถูกส่งเป็น BREAKING ถ้า AI ให้คะแนน ≥ ค่านี้ (1-10)
BREAKING_NEWS_THRESHOLD=8

# คำที่จะ trigger BREAKING NEWS ถ้าปรากฏในข่าว
KEYWORD_ALERTS=AI,AGI,breakthrough,crisis,crash,emergency,สงคราม,ระเบิด
```

---

### เปลี่ยนชื่อ Channel Discord

แก้ไขที่ [src/utils/config.ts](src/utils/config.ts):

```typescript
export const CHANNEL_NAMES: Record<NewsCategory, string> = {
  AI: 'ai-news',         // ← เปลี่ยนชื่อ channel ที่นี่
  IT: 'it-news',
  // ...
};
```

ชื่อใน config ต้องตรงกับชื่อ Text Channel ใน Discord Server พอดี

---

### เปลี่ยนสี / Emoji ของแต่ละหมวด

แก้ไขที่ [src/discord/embedBuilder.ts](src/discord/embedBuilder.ts) ในส่วน `CATEGORY_META`:

```typescript
AI: { color: '#00D166', emoji: '🤖', label: 'ปัญญาประดิษฐ์', channelName: 'ai-news' },
```

---

## ตัวแปรสภาพแวดล้อม (.env) ทั้งหมด

| ตัวแปร | ค่าเริ่มต้น | คำอธิบาย |
|---|---|---|
| `DISCORD_BOT_TOKEN` | (จำเป็น) | Token ของ Discord Bot |
| `DISCORD_GUILD_ID` | (จำเป็น) | ID ของ Discord Server |
| `OLLAMA_URL` | `http://localhost:11434` | URL ของ Ollama API |
| `OLLAMA_MODEL` | `qwen3:8b` | โมเดล Ollama ที่ใช้ |
| `OLLAMA_TIMEOUT_MS` | `60000` | timeout การเรียก AI (ms) |
| `CRON_SCHEDULE` | `*/5 * * * *` | ความถี่ดึงข่าว (cron expression) |
| `MAX_ITEMS_PER_FEED` | `5` | จำนวนข่าวสูงสุดต่อแหล่ง/รอบ |
| `STORAGE_FILE` | `data/storage.json` | path ไฟล์เก็บข้อมูล |
| `BREAKING_NEWS_THRESHOLD` | `8` | คะแนนขั้นต่ำสำหรับ Breaking News |
| `KEYWORD_ALERTS` | `AI,AGI,...` | คำที่ trigger Breaking News |
| `LOG_LEVEL` | `info` | ระดับ log: debug/info/warn/error |

---

## คำสั่ง npm

```bash
npm run dev        # รันด้วย ts-node (development)
npm run build      # compile TypeScript → dist/
npm start          # รัน dist/index.js (production)
npm run typecheck  # ตรวจ type error โดยไม่ compile
```

---

## การแก้ปัญหาที่พบบ่อย

| ปัญหา | วิธีแก้ |
|---|---|
| `Missing required environment variable: DISCORD_BOT_TOKEN` | ตรวจสอบว่าสร้างไฟล์ `.env` แล้วและกรอก token ถูกต้อง |
| บอทไม่ส่งข้อความในช่อง | ตรวจสอบชื่อ channel ใน `config.ts` ว่าตรงกับชื่อใน Discord |
| Ollama timeout | เพิ่ม `OLLAMA_TIMEOUT_MS=120000` ใน `.env` หรือลองโมเดลที่เล็กกว่า |
| JSON parse error จาก AI | ปกติ fallback chain จะจัดการเอง ถ้าเกิดบ่อยให้ลด temperature ใน `ollamaService.ts` |
| ข่าวซ้ำยังถูกส่ง | ลบ `data/storage.json` แล้วรันใหม่ (cache จะถูกสร้างใหม่) |

---

*อัปเดตล่าสุด: 2026-05-13*
