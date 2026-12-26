# Hello Police

**One approved complaint record for every call, walk-in, or uploaded file — routed to the right unit with a deadline.**

A hackathon prototype demonstrating AI-assisted police reporting and case management. Uses fictional data only and is not an official Nepal Police service.

## Features

### 1. AI-Assisted Report Writing
- Upload recorded calls or complaint PDFs.
- Transcribe audio and identify speakers.
- Extract structured complaint fields with timestamps and confidence scores.
- Generate drafts for officer review.
- Require officer identity verification before approval.
- Register cases locally or forward them to the appropriate unit with a deadline.

### 2. Citizen Assistance
- Submit complaints through text, voice, audio, or PDF.
- Identify complaint categories and suggest relevant police offices.
- View legal information, citizen rights, and nearby offices.
- Submit requests without login and receive a tracking number.

### 3. Control Room
- Monitor cases by status: Waiting, Accepted, and Late.
- Get AI-assisted routing suggestions.
- Assign cases and monitor response deadlines.
- Verify the integrity of the audit log.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Leaflet |
| Backend | Node.js, Express.js, MongoDB, Socket.IO |
| AI/ML | Python, FastAPI, faster-whisper, WhisperX |
| Authentication | JWT, face-api.js |
| Storage | Local file storage |
| Audit | Append-only, hash-chained audit logs |

## Key Principles

- AI generates drafts; authorized officers make final decisions.
- Every extracted field includes its source and confidence.
- Missing information is flagged instead of being guessed.
- Officer identity verification is required for approval.
- Every case handoff has a deadline and escalation path.
- Legal information comes from predefined, verified cards.
- Emergency number **100** remains accessible without login or AI.

## Getting Started

### Prerequisites
- Node.js and npm
- Python 3
- MongoDB Community Server

### 1. Backend

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

Backend: `http://localhost:4000`

### 2. ML Service

```bash
cd ml
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install "av<19"
cp .env.example .env
python -m uvicorn app.main:app --host 0.0.0.0 --port 8001
```

Optional environment variables:
- `HF_TOKEN` — WhisperX speaker diarization.
- `GROQ_API_KEY` — AI-assisted text improvement.

### 3. Frontend

```bash
cd client
npm install
npm run dev
```

Frontend: `http://localhost:5173`

Ensure the Vite proxy points to `http://127.0.0.1:4000`.

## AI Provider Configuration

Configure `server/.env`:

```env
AI_PROVIDER=self
AI_BASE_URL_SELF=http://127.0.0.1:8001
AI_BASE_URL_MATE=http://127.0.0.1:8000
AI_TIMEOUT_MS=120000
```

Set `AI_PROVIDER=mate` to switch to another ML service without changing application code.

## Demo Accounts

| Role | Email / Identity | Password |
|---|---|---|
| Citizen | `9866720186` | `Test1@07s` |
| Officer | `testofficer@gmail.com` | `Testofficer1@07s` |
| Department | `tokha.station@nepalipolice.gov.np` | `Department1@07s` |
| Admin | `Admin@gmail.com` | `Admin@07s` |

Demo login options are also available on the login page.

## Main Routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/report` | Submit a complaint |
| `/report/where` | Legal information and nearby offices |
| `/track` | Track submitted requests |
| `/map` | View police stations |
| `/my-reports` | Citizen case history |
| `/my-cases` | Officer case management |
| `/new` | Create a report |
| `/draft/:caseId` | Review and approve reports |
| `/control` | Supervisor control room |

## Important API Endpoints

| Endpoint | Purpose |
|---|---|
| `/api/auth` | Authentication and identity |
| `/api/cases` | Case management |
| `/api/handoffs` | Case assignment and acknowledgement |
| `/api/public` | Public complaint submission and tracking |
| `/api/triage` | Case classification and routing |
| `/api/ai` | AI processing |
| `/api/demo/audit/verify` | Audit integrity verification |

**ML Service:** `/health`, `/transcribe`, `/extract`, `/classify`, `/triage`, `/extract-pdf`, `/improve`

## Demo Workflow

1. **Citizen:** Submit a sample complaint and receive a tracking number.
2. **Officer:** Upload a recorded call, review the AI-generated draft, verify identity, and approve the report.
3. **Control Room:** Assign the case to another unit, monitor its deadline, and verify the audit log.
4. **Map:** Demonstrate nearby police stations.
5. **Language:** Switch between Nepali and English.

