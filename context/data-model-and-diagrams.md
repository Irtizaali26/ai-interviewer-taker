# Data Model & Diagrams

Current database design and system diagrams for SmartPrep, expressed in Mermaid so they render in any Markdown viewer that supports it (GitHub, VS Code with a Mermaid extension, etc.). This is the reference the AI agent reads before touching the schema, auth, or the interview/VAPI flow.

Scope note: the schema below reflects the **full** target system. Not all of it is populated during the 30% milestone — `ReportCard` and `CodeSubmission` are created/used in later phases. See `build-plan.md`.

---

## 1. Database Design (MongoDB via Mongoose)

Five collections, mirroring the SDD ER model. All primary keys are Mongo `ObjectId` (`_id`); foreign keys are `ref`-linked ObjectIds. Enums come from `constants/` (backend). `timestamps: true` adds `createdAt`/`updatedAt`.

### Collections

**users**
| Field | Type | Notes |
| ----- | ---- | ----- |
| _id | ObjectId | PK |
| name | String | required |
| email | String | required, **unique**, lowercased, indexed |
| passwordHash | String | `select: false`; absent for OAuth-only accounts |
| authProvider | String | enum: `local` \| `google` \| `github` |
| oauthId | String | provider user id (OAuth accounts) |
| role | String | enum: `free` \| `premium` \| `admin` (default `free`) |
| profile | Object | `{ academicBackground, targetRoles[], preferredDomains[] }` |
| isProfileComplete | Boolean | default `false` |
| createdAt / updatedAt | Date | timestamps |

**interviewsessions**
| Field | Type | Notes |
| ----- | ---- | ----- |
| _id | ObjectId | PK |
| user | ObjectId → users | required, indexed |
| type | String | enum: `hr` \| `python` \| `system_design` \| `web_development` |
| persona | String | enum: `strict` \| `friendly` \| `technical` |
| status | String | enum: `created` \| `in_progress` \| `completed` \| `interrupted` (default `created`) |
| vapiCallId | String | VAPI call id |
| startTime / endTime | Date | |
| createdAt / updatedAt | Date | timestamps |

**transcripts**
| Field | Type | Notes |
| ----- | ---- | ----- |
| _id | ObjectId | PK |
| session | ObjectId → interviewsessions | required, indexed |
| order | Number | position in the conversation |
| question | String | |
| answerText | String | |
| timestamp | Date | |

**reportcards** _(later phase)_
| Field | Type | Notes |
| ----- | ---- | ----- |
| _id | ObjectId | PK |
| session | ObjectId → interviewsessions | required, **unique** (one per session) |
| relevanceScore / keywordScore / fluencyScore / overallScore | Number | 0–100 |
| perQuestion | Array | `[{ question, relevance, keyword, fluency, notes }]` |
| weakAreas | [String] | |

**codesubmissions** _(later phase)_
| Field | Type | Notes |
| ----- | ---- | ----- |
| _id | ObjectId | PK |
| session | ObjectId → interviewsessions | required, indexed |
| code | String | |
| language | String | enum: `python` \| `java` \| `cpp` \| `javascript` |
| feedback | String | GPT-4o evaluation |
| createdAt / updatedAt | Date | timestamps |

### Relationships
- User `1 .. *` InterviewSession — a user initiates many sessions.
- InterviewSession `1 .. *` Transcript — each session contains many Q/A entries.
- InterviewSession `1 .. 1` ReportCard — each completed session produces exactly one report.
- InterviewSession `0 .. *` CodeSubmission — technical questions may add code submissions.

### Indexes
- `users.email` (unique), `interviewsessions.user`, `transcripts.session`, `reportcards.session` (unique), `codesubmissions.session`.

---

## 2. ER Diagram (Mermaid)

```mermaid
erDiagram
    USER ||--o{ INTERVIEW_SESSION : initiates
    INTERVIEW_SESSION ||--o{ TRANSCRIPT : contains
    INTERVIEW_SESSION ||--|| REPORT_CARD : produces
    INTERVIEW_SESSION ||--o{ CODE_SUBMISSION : "may include"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string authProvider
        string oauthId
        string role
        object profile
        boolean isProfileComplete
        date createdAt
        date updatedAt
    }

    INTERVIEW_SESSION {
        ObjectId _id PK
        ObjectId user FK
        string type
        string persona
        string status
        string vapiCallId
        date startTime
        date endTime
        date createdAt
        date updatedAt
    }

    TRANSCRIPT {
        ObjectId _id PK
        ObjectId session FK
        number order
        string question
        string answerText
        date timestamp
    }

    REPORT_CARD {
        ObjectId _id PK
        ObjectId session FK
        number relevanceScore
        number keywordScore
        number fluencyScore
        number overallScore
        array perQuestion
        array weakAreas
    }

    CODE_SUBMISSION {
        ObjectId _id PK
        ObjectId session FK
        string code
        string language
        string feedback
        date createdAt
        date updatedAt
    }
```

---

## 3. Use Case Diagram (Mermaid)

Actors: **Candidate** (primary) and **System (VAPI / LLM)** (secondary, generates adaptive questions). Use cases marked `[30%]` are in the current milestone; the rest are later phases.

```mermaid
flowchart LR
    candidate["Candidate<br/>(User)"]
    system["System<br/>(VAPI / LLM)"]

    subgraph SP["SmartPrep"]
        uc1(["Register / Login  [30%]"])
        uc2(["Select Interview Type &amp; Persona  [30%]"])
        uc3(["Conduct Voice Interview  [30% basic]"])
        uc4(["Generate Adaptive Question"])
        uc5(["Submit Code (Technical Track)"])
        uc6(["View Report Card"])
        uc7(["Track Progress on Dashboard"])
        uc8(["Replay Past Interview"])
    end

    candidate --- uc1
    candidate --- uc2
    candidate --- uc3
    candidate --- uc5
    candidate --- uc6
    candidate --- uc7
    candidate --- uc8

    uc3 -. "&laquo;include&raquo;" .-> uc4
    system --- uc4

    classDef actor fill:#dbeafe,stroke:#155dfc,color:#0b1b3a,stroke-width:1px;
    class candidate,system actor;
```

---

## 4. Sequence Diagram — Full Voice Interview (Target System)

Shows the complete flow including adaptive questioning, the Web Dev model branch, and scoring. Several parts (adaptive follow-ups, Web Dev routing, analytics) are **later phases**.

```mermaid
sequenceDiagram
    actor C as Candidate
    participant FE as Frontend (React)
    participant V as VAPI (STT to LLM to TTS)
    participant WD as WebDev Model (FastAPI)
    participant BE as Backend (Express)
    participant DB as MongoDB
    participant AN as Analytics (NLP)

    C->>FE: Choose type + persona, Start
    FE->>BE: POST /api/interviews (Bearer JWT)
    BE->>DB: create InterviewSession
    DB-->>BE: session id
    BE-->>FE: { session }

    FE->>V: start(assistantConfig from type + persona)
    V-->>C: Ask first question (voice)
    C-->>V: Spoken answer
    V->>V: STT then LLM then TTS

    alt Web Development track
        V->>WD: request domain question
        WD-->>V: generated question
    end

    V-->>C: Adaptive follow-up (voice)
    Note over C,V: loop until time limit or Candidate ends

    C->>FE: End interview
    FE->>V: stop()
    V-->>FE: final transcript
    FE->>BE: POST /interviews/:id/transcript
    FE->>BE: POST /interviews/:id/end
    BE->>DB: save Transcript, status = completed
    BE->>AN: queue transcript for scoring
    AN->>DB: save ReportCard
    C->>FE: Open Report
    FE->>BE: GET /reports/:id
    BE-->>FE: Report Card
    FE-->>C: Show Report Card
```

---

## 5. Sequence Diagram — Phase 1 (30% Milestone)

Only what the 30% milestone builds: **Auth (JWT/OAuth) → create session → basic VAPI voice round-trip → transcript retrieval + persistence.** Adaptive follow-ups, Web Dev model routing, scoring, and the Report Card are explicitly **out of 30% scope** and shown as a deferred note.

```mermaid
sequenceDiagram
    actor C as Candidate
    participant FE as Frontend (React + Vite)
    participant BE as Backend (Express)
    participant DB as MongoDB
    participant V as VAPI (basic)

    Note over C,DB: Auth  (Module 1)
    C->>FE: Register / Login
    FE->>BE: POST /api/auth/login
    BE->>DB: find user, verify (bcrypt)
    DB-->>BE: user
    BE-->>FE: { user, token (JWT) }
    FE->>FE: store token in useAuthStore

    Note over C,DB: Create session  (Modules 3-UI / 7)
    C->>FE: Select type + persona, Start
    FE->>BE: POST /api/interviews (Bearer JWT)
    BE->>DB: create InterviewSession (status = created)
    DB-->>BE: session id
    BE-->>FE: { session }

    Note over C,V: Basic voice session  (Module 2, partial)
    FE->>V: start(assistantConfig from type + persona)
    V-->>C: Ask question (voice)
    C-->>V: Spoken answer
    V-->>FE: transcript events (final)

    Note over C,DB: End + persist transcript  (Module 7)
    C->>FE: End interview
    FE->>V: stop()
    V-->>FE: final transcript
    FE->>BE: POST /interviews/:id/transcript
    FE->>BE: POST /interviews/:id/end
    BE->>DB: save Transcript, status = completed
    BE-->>FE: { success }

    Note over FE,DB: Scoring and Report Card = 60% (NOT in 30%)
```

---

## 6. Notes for Implementers

- The `type` and `persona` string values in the schema map to the frontend `INTERVIEW_TYPES` / `PERSONAS` constants — keep the two enum lists in sync (backend `constants/index.js` ↔ frontend `config/constants.js`).
- `vapiCallId` is stored on the session so a transcript can be re-fetched server-side via the VAPI private key if the client fails to deliver it.
- A mid-session disconnect sets `status = interrupted` and still saves whatever transcript entries exist (SRS REL-1, UC-3 exception).
- Verify the exact VAPI event/method names against the live SDK before wiring feature 09; record any deltas in `progress-tracker.md` → Notes.
