# Feedback Aggregation Dashboard

AI-powered feedback analysis platform built on Cloudflare's edge infrastructure with sentiment analysis and real-time analytics.

## Live Demo

- **Dashboard**: https://feedback-dashboard-f39.pages.dev
- **API**: https://feedback-aggregation.chidinmaigwegbe.workers.dev

## Architecture

Built entirely on Cloudflare's edge computing platform:

```
┌─────────────────┐
│  Cloudflare     │  Static hosting, global CDN
│  Pages          │
└────────┬────────┘
         │ API calls
         ▼
┌─────────────────┐
│  Cloudflare     │  API endpoints, routing
│  Workers        │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌───────┐  ┌──────────┐
│  D1   │  │ Workers  │  Sentiment analysis
│  DB   │  │   AI     │  Natural language chat
└───────┘  └──────────┘
```

### Tech Stack

- **Cloudflare Workers** - Serverless compute at the edge
- **Cloudflare D1** - Distributed SQLite database
- **Workers AI** - Built-in AI models
  - DistilBERT for sentiment analysis
  - Llama 3.1 8B for chat queries
- **Cloudflare Pages** - Static site hosting
- **Chart.js** - Data visualizations

### Why This Stack?

- ⚡ Global edge performance (sub-50ms response times)
- 🔧 Zero infrastructure management
- 💰 Free tier supports production use
- 🤖 Integrated AI (no external APIs needed)
- 📝 Full TypeScript support

## Features

✅ Drag-and-drop JSON file upload
✅ AI-powered sentiment analysis
✅ Natural language chat interface
✅ Real-time analytics dashboard
✅ Interactive charts and filtering
✅ RESTful API

## Quick Start

### Running Locally

1. **Install dependencies**
```bash
npm install
```

2. **Start worker**
```bash
npm run dev
# Runs on http://localhost:8787
```

3. **Start frontend**
```bash
cd frontend
python3 -m http.server 3001
# Open http://localhost:3001
```

4. **Load sample data**
Click "Load Sample Data" button in the dashboard

### Deploy

```bash
# Deploy worker
npm run deploy

# Deploy frontend
wrangler pages deploy frontend --project-name=feedback-dashboard
```

## API Endpoints

**Upload Feedback**
```bash
POST /api/upload
Content-Type: multipart/form-data
```

**Get Analytics**
```bash
GET /api/analytics
```

**List Feedback**
```bash
GET /api/feedback?sentiment=positive&category=ux&limit=20
```

**AI Chat**
```bash
POST /api/chat
```

## Expected JSON Format

```json
[
  {
    "user_name": "Alice Johnson",
    "user_email": "alice@example.com",
    "feedback_text": "The dashboard loads really fast!",
    "category": "ux",
    "created_at": "2026-01-15T10:30:00Z"
  }
]
```

**Required**: `feedback_text`
**Optional**: `user_name`, `user_email`, `category`, `created_at`

## Project Structure

```
/pmtask/
├── wrangler.toml              # Worker configuration
├── schema.sql                 # Database schema
├── src/
│   ├── index.ts              # Worker entry point
│   ├── router.ts             # Route handler
│   ├── handlers/             # API handlers
│   ├── db/                   # Database queries
│   └── utils/                # Utilities
└── frontend/
    ├── index.html            # Dashboard UI
    ├── style.css             # Styling
    ├── app.js                # Frontend logic
    └── comprehensive-feedback-data.json  # Sample data (35 entries)
```

## Database Schema

```sql
CREATE TABLE feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_name TEXT,
  user_email TEXT,
  feedback_text TEXT NOT NULL,
  sentiment TEXT,              -- positive, negative, neutral
  sentiment_score REAL,
  category TEXT,               -- bug, feature, ux, performance, docs
  created_at DATETIME,
  processed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

**Built with Cloudflare Workers, D1, and Workers AI**
