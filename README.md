# Voice2Blueprint AI

> **"Speak Your Idea. Architect Your Future."**  
> An elite AI-powered project architect that transforms natural-language ideas into structured, visual, implementation-ready engineering blueprints with voice dictation, interactive Mermaid diagrams, relational schemas, and runnable code scaffolding.

---

## 🌟 Overview & Product Identity

**Voice2Blueprint AI** is not another generic AI chatbot. Its sole purpose is to convert raw, unstructured concepts into multi-stage technical blueprints that developers, students, researchers, and technical founders can immediately use to begin building.

### Core Capabilities
- 🎙️ **Voice-to-Blueprint Ingestion:** Real-time Web Speech audio dictation with live waveform visualizer, continuous transcription, and instant text editing.
- 📐 **12-Stage Structured Engineering Pipeline:**
  1. **Executive Project Summary:** Scope boundaries, problem/solution matrix, core objectives.
  2. **Requirements Matrix:** Functional (FR-001..) & Non-Functional (NFR-001..) specifications with target SLAs and RBAC roles.
  3. **Technology Stack Advisor:** Rationale, alternatives, and architecture style comparison.
  4. **System Architecture Designer:** Interactive Mermaid graphs with zoom, pan, and SVG export.
  5. **Database Architecture & SQL DDL:** Entity-Relationship (ER) diagrams, PostgreSQL/MySQL DDL schemas, and index recommendations.
  6. **REST API OpenAPI Specifications:** Endpoints, request/response JSON schemas, and error codes.
  7. **Interactive Workflows & State Machines:** Flowcharts modeling edge recovery and data lifecycles.
  8. **AI / ML Pipeline Synthesis:** Model architectures (TCN, Transformers, LightGBM), drift monitoring, and ONNX serving.
  9. **Feasibility & Risk Matrix:** Quantified scores (0-100) across technical, financial, and operational vectors.
  10. **Cost & Resource Estimation:** Monthly cloud infrastructure budgets and team requirements.
  11. **Implementation Roadmap:** Phased Gantt milestones and task delivery schedules.
  12. **Runnable Code Scaffolding:** Complete file trees with starter code files.
- 🤖 **Conversational Project Architect:** In-project contextual AI assistant capable of answering technical trade-off questions (*"Why PostgreSQL?"*, *"How do we scale to 100k RPS?"*).
- ⚖️ **Architecture Trade-offs & Gap Detector:** Side-by-side comparison of **Budget-Friendly**, **Balanced**, and **Scalable Enterprise** tiers, plus automated vulnerability gap detection.
- 📦 **Multi-Format Deliverables:** Instant export to **GitHub-Flavored Markdown**, **JSON schema**, and **downloadable Starter Code ZIP**.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons |
| **3D & Graphics** | Three.js WebGL Holographic Hero Scene with mouse parallax |
| **Diagrams** | Mermaid.js with interactive zoom, pan, and SVG export |
| **Backend** | Next.js Server Route Handlers, Zod Runtime Validation |
| **Database** | Prisma ORM with SQLite (Default zero-friction local storage) or PostgreSQL |
| **AI Layer** | Provider abstraction supporting Google Gemini 1.5, OpenAI, Groq, or Native Zero-Key Intelligent Synthesizer |
| **Packaging** | JSZip for automated client-side starter code archive generation |

---

## 🚀 Quickstart & Setup Guide

### 1. Prerequisites
- **Node.js**: v18.18+ or v20+ / v22+ (verified on Node v22.23.2)
- **npm**: v9+ / v10+

### 2. Clone and Install Dependencies
```bash
git clone https://github.com/BharathS-prog/FuelGuard_AI.git Voice2blueprint_AI
cd Voice2blueprint_AI
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default `.env` configuration (works 100% out of the box with zero external setup):
```env
DATABASE_URL="file:./dev.db"
AI_PROVIDER="demo"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Optional: To enable live external LLM generation
GEMINI_API_KEY=""
OPENAI_API_KEY=""
```

### 4. Initialize Database
Initialize the Prisma SQLite database and apply models:
```bash
npx prisma generate
npx prisma db push
```

### 5. Start the Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🧪 Automated Testing

Run the automated test suite covering blueprint synthesis, validation constraints, and export utilities:
```bash
npm test
```

Run TypeScript compilation check:
```bash
npx tsc --noEmit
```

Build production bundle:
```bash
npm run build
```

---

## 📁 Project Directory Structure

```
Voice2blueprint_AI/
├── app/
│   ├── api/
│   │   └── projects/
│   │       ├── route.ts              # Projects collection API (CRUD & seeding)
│   │       └── [id]/
│   │           ├── route.ts          # Project single resource & versioning
│   │           └── chat/route.ts     # Conversational Project Architect API
│   ├── create/page.tsx               # Voice & text idea input workspace
│   ├── dashboard/page.tsx            # Project workspace dashboard
│   ├── projects/[id]/page.tsx        # Flagship interactive blueprint workspace
│   ├── settings/page.tsx             # AI provider & database settings
│   ├── privacy/page.tsx              # Privacy policy & data sovereignty
│   ├── terms/page.tsx                # Terms of service & IP ownership
│   ├── globals.css                   # Dark cyber theme tokens & styles
│   ├── layout.tsx                    # Root layout with SEO metadata
│   └── page.tsx                      # Futuristic 3D landing page
├── components/
│   ├── diagrams/
│   │   └── MermaidViewer.tsx         # Interactive Mermaid renderer with zoom & SVG export
│   ├── layout/
│   │   ├── Navbar.tsx                # Sticky glassmorphic navigation
│   │   └── Footer.tsx                # Application footer & status monitor
│   ├── three/
│   │   └── HeroScene.tsx             # WebGL 3D holographic AI core with orbital rings
│   └── voice/
│       └── VoiceInputWidget.tsx      # Browser Web Speech API recorder & audio visualizer
├── lib/
│   ├── ai/
│   │   ├── provider.ts               # Universal AI provider service layer
│   │   └── synthesizer.ts            # Domain-adaptive neural blueprint synthesizer
│   ├── database/
│   │   └── prisma.ts                 # Prisma Client singleton
│   ├── export/
│   │   └── exporter.ts               # Markdown, JSON, and ZIP archive generators
│   ├── types/
│   │   └── blueprint.ts              # Core TypeScript domain models
│   └── validation/
│       └── blueprintSchema.ts        # Zod request validation schemas
├── prisma/
│   └── schema.prisma                 # Prisma database models
├── tests/
│   ├── synthesizer.test.ts           # Unit tests for 12-stage blueprint synthesis
│   ├── validation.test.ts            # Tests for input validation & error handling
│   └── exporter.test.ts              # Tests for Markdown & ZIP export
├── .env.example                      # Template environment variables
├── package.json                      # Project dependencies and scripts
└── tsconfig.json                     # Strict TypeScript configuration
```

---

## 🔒 Security & Privacy Architecture

- **Server-Side Secret Isolation:** All API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`) remain strictly on the server and are never bundled into client JavaScript.
- **Client-Side Speech Processing:** Audio is transcribed via browser speech primitives with zero telemetry or audio recording retention.
- **Input Sanitization:** Every incoming API payload is verified using Zod schemas to prevent prototype pollution or parameter tampering.
- **Database Injection Immunity:** Parameterized queries via Prisma ORM guarantee complete protection against SQL injection attacks.

---

## 🚢 Deployment Guidelines

### Deploying to Vercel
1. Push repository to GitHub.
2. Import project into [Vercel](https://vercel.com).
3. If using serverless edge, configure a hosted PostgreSQL database (such as Supabase, Neon, or AWS RDS) and set `DATABASE_URL` in the Vercel project environment settings.
4. Deploy!

### Deploying via Docker
Build and run the container:
```bash
docker build -t voice2blueprint-ai .
docker run -p 3000:3000 -e DATABASE_URL="file:./dev.db" voice2blueprint-ai
```

---

## 📜 License
MIT License. Built for student innovation, hackathons, research prototypes, and venture scaling.
