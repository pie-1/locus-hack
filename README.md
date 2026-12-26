# Hello Police

**AI-assisted police workflow and case management system.**

Hello Police helps police officers convert Nepali complaints into structured reports, route cases to the appropriate police units, and track responses with accountability.

## Core Features

- **AI Report Drafting:** Transcribes Nepali audio and extracts structured complaint fields with timestamps and confidence scores. Officers review and approve every report.
- **Smart Case Routing:** Identifies complaint types and suggests the appropriate police unit, with location-based department discovery and legal information.
- **Control Room:** Supports call monitoring, AI-assisted priority classification, unit assignment, and emergency escalation.
- **Case Tracking:** Tracks case ownership, handoffs, deadlines, acknowledgements, and escalation.
- **Accountability:** Maintains a verifiable, hash-chained audit log of system activities.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| AI Service | Python, FastAPI |
| Real-time | Socket.IO |
| Authentication | JWT, bcrypt |
| Maps & Location | Leaflet |
| Face Verification | face-api.js |


**Important:** AI generates suggestions and report drafts only. Node.js manages all database operations, and officers retain final approval authority.

## Getting Started

### 1. Backend

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

Configure your MongoDB connection in `.env`.

Backend: `http://localhost:4000`

### 2. AI Service 

```bash
cd ai
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

AI service: `http://localhost:8000`

### 3. Frontend

```bash
cd client
npm install
npm run dev
```

Frontend: `http://localhost:5173`


## Project Structure

```text
hello-police/
├── client/       # React frontend
├── server/       # Express backend and MongoDB
└── ai/           # FastAPI AI service
```

## Key Principles

- Human approval before case registration and handoff.
- Evidence-linked fields with confidence scores.
- Role-based access and sensitive case protection.
- Traceable case ownership and escalation.
- Append-only, verifiable audit records.
- AI does not determine guilt or generate legal advice.

---

**Hello Police — Every complaint deserves the right attention and action.**