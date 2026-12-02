# Architect Compass: Phase 1 Plan

> Your single guide to Salesforce clouds for architect interviews. Service Cloud comes first, followed by Sales Cloud, Experience Cloud and Public Sector Solutions using the same pattern.
>
> Status: **Phase 1: Plan + Mockup.** Nothing has been installed and no app code exists yet. The clickable mockup is in `mockup/index.html`.

---

## 1. Architecture and stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js (App Router) and TypeScript `strict` | Server Components handle the read views. Server Actions and Route Handlers handle admin writes. The exact version gets pinned at scaffold time (see Open decision D2). |
| Styling | Tailwind CSS | The mockup uses the same utility classes, so screens carry over almost one-to-one. |
| Database | PostgreSQL with Prisma ORM | Local: Postgres 16 via `docker-compose.yml`. Production: Neon via the Vercel Marketplace. |
| Diagrams | Mermaid | Diagrams are stored as **source text** in `*Mermaid` columns and in ` ```mermaid ` fences inside Markdown fields. A client component renders them, lazily and with themes. |
| Long text | Markdown | Rendered with `react-markdown` and `remark-gfm`. A custom `code` renderer turns `mermaid` fences into diagrams. |
| Validation | Zod | One schema module is shared by the seed loader, admin forms, import and the check scripts. |
| Content in Git | `/content/<cloud>/*.json` | `prisma/seed.ts` loads it as an idempotent upsert by slug, so the database can be rebuilt from Git at any time. |
| Admin protection | `ADMIN_PASSWORD` and a signed HttpOnly session cookie | Enforced in Next.js middleware (called `proxy.ts` in Next 16 [verify]) **and** re-checked inside every write action or handler. Read pages are public. |

```mermaid
flowchart LR
  subgraph Browser
    RV[Read views<br/>RSC pages]
    AD[Admin UI<br/>forms + live preview]
    PM[Practice mode]
  end
  subgraph Vercel["Vercel (Next.js)"]
    MW[proxy / middleware<br/>admin cookie check]
    SA[Server Actions<br/>admin CRUD]
    API[Route handlers<br/>export / import / progress]
    Q[Query layer<br/>src/lib/queries]
  end
  DB[(Postgres<br/>Neon in prod<br/>Docker locally)]
  GIT[/content/*.json<br/>in Git/]
  SEED[prisma/seed.ts]
  RV --> Q
  AD --> MW --> SA --> DB
  PM --> API
  API --> DB
  Q --> DB
  GIT --> SEED --> DB
  API -- export JSON --> AD
```

### Key design principles
1. **Cloud-agnostic from day one.** Every content table hangs off `Cloud`. No code path mentions "Service Cloud". Routes are `/clouds/[cloud]/…`, and you add a new cloud by adding a `content/<slug>/` folder (or one admin form).
2. **Slugs are natural keys.** Seed files, export and import all key on slugs, never on database ids. That makes Git-to-DB round-trips deterministic.
3. **Mermaid stays as text.** It can be edited, diffed and validated by a script. Nothing is stored as pre-rendered SVG.
4. **Composites are labelled.** `Implementation.isComposite` defaults to `true`, and the UI shows a "Realistic composite, not a real customer" badge.
5. **Accuracy markers are first-class.** `[verify]` in any text field renders as an amber chip, and `scripts/check-content.ts` lists every remaining marker.

### Folder structure

```
architect-compass/
├─ PLAN.md
├─ README.md                      # Phase 2
├─ mockup/index.html              # Phase 1 clickable mockup
├─ docker-compose.yml             # local Postgres 16
├─ .env.example                   # names only, no values
├─ prisma.config.ts               # Prisma 7 style config: datasource URL, seed command [verify]
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts                     # loads /content → DB (idempotent upsert)
├─ content/
│  ├─ tags.json
│  └─ service-cloud/
│     ├─ cloud.json
│     ├─ concept.case-lifecycle.json        # one file per entity, so diffs stay readable
│     ├─ impl.telecom-contact-centre.json   # nested: entities, integrations, decisions, talk track
│     └─ question.sc-q01.json               # nested: follow-ups
├─ scripts/
│  ├─ check-seed.ts               # prints counts, exits non-zero below thresholds
│  ├─ check-diagrams.ts           # mermaid.parse on every stored diagram
│  ├─ check-content.ts            # lists every [verify] marker
│  └─ content-pull.ts             # export bundle → /content files (DB → Git)
└─ src/
   ├─ proxy.ts                    # (middleware.ts on Next ≤15) admin gate
   ├─ app/
   │  ├─ page.tsx                                   # Home
   │  ├─ clouds/[cloud]/page.tsx                    # Cloud overview
   │  ├─ clouds/[cloud]/concepts/[slug]/page.tsx
   │  ├─ clouds/[cloud]/implementations/[slug]/page.tsx   # ?tab=
   │  ├─ interview/page.tsx                         # bank + filters (search params)
   │  ├─ interview/practice/page.tsx
   │  ├─ interview/[slug]/page.tsx
   │  ├─ admin/login/page.tsx
   │  ├─ admin/(protected)/…                        # dashboard + CRUD screens
   │  └─ api/
   │     ├─ admin/export/route.ts
   │     ├─ admin/import/route.ts
   │     └─ progress/route.ts
   ├─ components/  (Markdown, MermaidDiagram, VerifyChip, Tabs, FilterBar, …)
   ├─ lib/
   │  ├─ db.ts                    # Prisma client singleton
   │  ├─ auth.ts                  # HMAC cookie sign/verify, timing-safe compare
   │  ├─ content/schema.ts        # Zod schemas (single source of shape)
   │  ├─ content/load.ts          # file → validated objects
   │  ├─ content/upsert.ts        # shared by seed + import
   │  └─ queries/*.ts
   └─ generated/prisma/           # Prisma client output (gitignored)
```

---

## 2. Database schema

### 2.1 Refinements to the brief
| Change | Why |
|---|---|
| Every content entity gets a `slug`, unique per cloud for concepts, implementations and questions | Stable keys for seed, export, import and URLs |
| `Cloud.status` (`ACTIVE` / `PLANNED`) plus `accent` | The Home grid can show upcoming clouds without content |
| `Concept.summary` (one line) | Used by cards, the concept map and the outline |
| `FollowUpQuestion` can belong to an **InterviewQuestion or a Concept**, with a CHECK constraint requiring exactly one | The concept page needs "common follow-ups" without a second table |
| `Integration.name`, `patternRationale` | The brief requires a justification for each pattern |
| `DataEntity.kind` enum replaces `standardOrCustom` | Adds Big Object, External Object and Platform Event, which matter in LDV and event designs |
| `ArchitectureDecision.title`, `context` | A short handle for tabs plus the forces at play |
| `InterviewQuestion.mustPrepare`, optional `conceptId` | Marks the 5 must-prepare questions and links questions to concepts |
| `Implementation.isComposite` (default `true`) | Accuracy rule: realistic composites are labelled |
| `StudyProgress.reviewCount`, unique on `(entityType, entityId)` | Single user: one row per item. Supports spaced practice later without a schema change |
| `TalkTrack` is 1:1 with `Implementation` (`implementationId @unique`) | Exactly one talk track per case study |

### 2.2 Prisma schema (draft)

```prisma
// prisma/schema.prisma  (Prisma 7 style: connection URL lives in prisma.config.ts) [verify at scaffold]
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

enum CloudStatus        { ACTIVE PLANNED }
enum EntityKind         { STANDARD CUSTOM BIG_OBJECT EXTERNAL_OBJECT PLATFORM_EVENT }
enum IntegrationPattern { REQUEST_REPLY FIRE_AND_FORGET BATCH_DATA_SYNC REMOTE_CALL_IN UI_UPDATE DATA_VIRTUALIZATION }
enum Direction          { INBOUND OUTBOUND BIDIRECTIONAL }   // relative to Salesforce
enum QuestionType       { SCENARIO CONCEPTUAL DESIGN TRADE_OFF CTA_BOARD }
enum Difficulty         { FOUNDATION INTERMEDIATE ADVANCED CTA }
enum ProgressEntity     { CONCEPT IMPLEMENTATION QUESTION }

model Cloud {
  id              String   @id @default(cuid())
  slug            String   @unique
  name            String
  summary         String
  status          CloudStatus @default(ACTIVE)
  accent          String   @default("indigo")
  conceptMapMermaid String?               // cloud overview diagram
  order           Int      @default(0)
  concepts        Concept[]
  implementations Implementation[]
  questions       InterviewQuestion[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model Concept {
  id                String   @id @default(cuid())
  cloudId           String
  cloud             Cloud    @relation(fields: [cloudId], references: [id], onDelete: Cascade)
  slug              String
  title             String
  summary           String
  simpleExplanation String   // markdown
  analogy           String   // markdown
  example           String   // markdown (worked example)
  diagramMermaid    String?
  keyPoints         String[]
  limitsAndGotchas  String   // markdown
  interviewAngle    String   // markdown: "How to say this in an interview"
  order             Int      @default(0)
  tags              Tag[]
  followUps         FollowUpQuestion[]
  questions         InterviewQuestion[]
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  @@unique([cloudId, slug])
  @@index([cloudId, order])
}

model Implementation {
  id                      String   @id @default(cuid())
  cloudId                 String
  cloud                   Cloud    @relation(fields: [cloudId], references: [id], onDelete: Cascade)
  slug                    String
  title                   String
  industry                String
  scale                   String   // illustrative design parameters, labelled as such
  isComposite             Boolean  @default(true)
  problemStatement        String
  businessContext         String
  solution                String
  landscapeDiagramMermaid String
  dataModelDiagramMermaid String
  securityAndSharing      String
  ldvAndPerformance       String
  governanceAndDevOps     String
  outcomesMetrics         String
  lessonsLearned          String
  order                   Int      @default(0)
  dataEntities            DataEntity[]
  integrations            Integration[]
  decisions               ArchitectureDecision[]
  talkTrack               TalkTrack?
  questions               InterviewQuestion[]
  tags                    Tag[]
  createdAt               DateTime @default(now())
  updatedAt               DateTime @updatedAt
  @@unique([cloudId, slug])
}

model DataEntity {
  id               String     @id @default(cuid())
  implementationId String
  implementation   Implementation @relation(fields: [implementationId], references: [id], onDelete: Cascade)
  objectName       String     // e.g. "Case", "Network_Outage__c", "Invoice__x"
  kind             EntityKind
  keyFields        String[]
  relationships    String     // markdown
  purpose          String
  order            Int        @default(0)
}

model Integration {
  id                 String   @id @default(cuid())
  implementationId   String
  implementation     Implementation @relation(fields: [implementationId], references: [id], onDelete: Cascade)
  name               String
  sourceSystem       String
  targetSystem       String
  pattern            IntegrationPattern
  patternRationale   String   // markdown: why this pattern
  direction          Direction
  protocolOrApi      String
  middleware         String?
  frequencyVolume    String
  errorHandlingRetry String
  securityAuth       String
  order              Int      @default(0)
}

model ArchitectureDecision {
  id                String   @id @default(cuid())
  implementationId  String
  implementation    Implementation @relation(fields: [implementationId], references: [id], onDelete: Cascade)
  title             String
  context           String
  decision          String
  optionsConsidered String[]
  chosenOption      String
  rationale         String
  tradeoffs         String
  order             Int      @default(0)
}

model TalkTrack {
  id                  String @id @default(cuid())
  implementationId    String @unique
  implementation      Implementation @relation(fields: [implementationId], references: [id], onDelete: Cascade)
  twoMinutePitch      String
  starStory           String   // markdown with S / T / A / R headings (Zod-validated)
  whatIdDoDifferently String
}

model InterviewQuestion {
  id               String   @id @default(cuid())
  cloudId          String
  cloud            Cloud    @relation(fields: [cloudId], references: [id], onDelete: Cascade)
  implementationId String?
  implementation   Implementation? @relation(fields: [implementationId], references: [id], onDelete: SetNull)
  conceptId        String?
  concept          Concept? @relation(fields: [conceptId], references: [id], onDelete: SetNull)
  slug             String
  type             QuestionType
  difficulty       Difficulty
  mustPrepare      Boolean  @default(false)
  question         String
  modelAnswer      String   // markdown
  keyPointsToHit   String[]
  redFlagAnswers   String[]
  order            Int      @default(0)
  followUps        FollowUpQuestion[]
  tags             Tag[]
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  @@unique([cloudId, slug])
  @@index([cloudId, type, difficulty])
}

/// Exactly one parent: CHECK ((("questionId" IS NOT NULL)::int + ("conceptId" IS NOT NULL)::int) = 1)
/// added as raw SQL in the first migration.
model FollowUpQuestion {
  id         String   @id @default(cuid())
  questionId String?
  question   InterviewQuestion? @relation(fields: [questionId], references: [id], onDelete: Cascade)
  conceptId  String?
  concept    Concept? @relation(fields: [conceptId], references: [id], onDelete: Cascade)
  followUp   String
  answer     String   // markdown
  order      Int      @default(0)
}

model Tag {
  id              String   @id @default(cuid())
  slug            String   @unique
  label           String
  concepts        Concept[]
  implementations Implementation[]
  questions       InterviewQuestion[]
}

/// Polymorphic on purpose (single user, three target tables). Deletes clean it up in the
/// same transaction as the parent delete. CHECK (confidence BETWEEN 1 AND 5) added in SQL.
model StudyProgress {
  id            String         @id @default(cuid())
  entityType    ProgressEntity
  entityId      String
  confidence    Int
  lastReviewed  DateTime       @default(now())
  reviewCount   Int            @default(1)
  personalNotes String?
  @@unique([entityType, entityId])
}
```

### 2.3 ERD

```mermaid
erDiagram
  CLOUD ||--o{ CONCEPT : has
  CLOUD ||--o{ IMPLEMENTATION : has
  CLOUD ||--o{ INTERVIEW_QUESTION : has
  IMPLEMENTATION ||--o{ DATA_ENTITY : models
  IMPLEMENTATION ||--o{ INTEGRATION : uses
  IMPLEMENTATION ||--o{ ARCHITECTURE_DECISION : records
  IMPLEMENTATION ||--o| TALK_TRACK : "pitched by"
  IMPLEMENTATION |o--o{ INTERVIEW_QUESTION : "optionally about"
  CONCEPT |o--o{ INTERVIEW_QUESTION : "optionally about"
  INTERVIEW_QUESTION ||--o{ FOLLOW_UP_QUESTION : "has (xor)"
  CONCEPT ||--o{ FOLLOW_UP_QUESTION : "has (xor)"
  TAG }o--o{ CONCEPT : tags
  TAG }o--o{ IMPLEMENTATION : tags
  TAG }o--o{ INTERVIEW_QUESTION : tags
  STUDY_PROGRESS }o..o| CONCEPT : "entityType+entityId"
  STUDY_PROGRESS }o..o| IMPLEMENTATION : "entityType+entityId"
  STUDY_PROGRESS }o..o| INTERVIEW_QUESTION : "entityType+entityId"

  CLOUD { string slug UK string name string status int order }
  CONCEPT { string slug string title text diagramMermaid string_array keyPoints }
  IMPLEMENTATION { string slug string industry bool isComposite text landscapeDiagramMermaid }
  INTEGRATION { string name enum pattern enum direction text patternRationale }
  ARCHITECTURE_DECISION { string title string_array optionsConsidered string chosenOption }
  INTERVIEW_QUESTION { string slug enum type enum difficulty bool mustPrepare }
  FOLLOW_UP_QUESTION { string followUp text answer }
  DATA_ENTITY { string objectName enum kind string_array keyFields }
  TALK_TRACK { text twoMinutePitch text starStory }
  TAG { string slug UK string label }
  STUDY_PROGRESS { enum entityType string entityId int confidence datetime lastReviewed }
```

---

## 3. Screens and navigation

| # | Route | Screen | Access |
|---|---|---|---|
| a | `/` | **Home**: cloud cards (status, counts, confidence ring = average StudyProgress), must-prepare shortcut | Public |
| b | `/clouds/[cloud]` | **Cloud overview**: concept map (Mermaid `mindmap` stored in `Cloud.conceptMapMermaid`), concept list grouped by theme, implementations, question count | Public |
| c | `/clouds/[cloud]/concepts/[slug]` | **Concept**: simple explanation · analogy · worked example · diagram · key points · limits & gotchas · "How to say this in an interview" · common follow-ups · related questions · confidence rating | Public (rating needs admin, see D4) |
| d | `/clouds/[cloud]/implementations/[slug]?tab=` | **Implementation**, tabbed: Problem · Solution · System Landscape · Data Model · Integrations · Key Decisions & Trade-offs · Interview Talk Track. The Solution tab also holds *Security & Sharing*, *LDV & Performance* and *Governance & DevOps*. The Talk Track tab also holds *Outcomes & Metrics* and *Lessons Learned*. | Public |
| e | `/interview` · `/interview/[slug]` · `/interview/practice` | **Interview prep**: bank with filters (cloud, topic tag, difficulty, type, must-prepare) as URL search params; Practice Mode: answer hidden → reveal → rate 1–5 → next | Public (saving ratings: D4) |
| f | `/admin/login`, `/admin`, `/admin/{clouds,concepts,implementations,integrations,questions,tags}/[new|id]`, `/admin/transfer` | **Admin**: dashboard (counts, `[verify]` backlog), CRUD forms with live Markdown and Mermaid preview, export/import | Password |

```mermaid
flowchart TD
  H[Home] --> CO[Cloud overview]
  H --> IP[Interview prep]
  CO --> C[Concept page]
  CO --> I[Implementation page]
  C -->|related questions| IP
  I -->|tab: Interview Talk Track| IP
  I --> T1[Problem] & T2[Solution] & T3[Landscape] & T4[Data Model] & T5[Integrations] & T6[Decisions] & T7[Talk Track]
  IP --> QD[Question detail]
  IP --> PM[Practice mode]
  H -.->|/admin| L[Admin login]
  L --> AD[Admin dashboard]
  AD --> FC[Concept form] & FI[Implementation form] & FG[Integration form] & FQ[Question form] & EX[Export / Import]
  FC & FI & FG & FQ -->|save → revalidatePath| C & I & IP
```

---

## 4. Service Cloud content outline

The 14 concepts are listed in the order you'd study them. Each one gets every field of the Concept model, including a Mermaid diagram and at least 2 concept-level follow-ups.

| # | Concept | One-line summary |
|---|---|---|
| 1 | Case management lifecycle | How a Case moves from creation to closure: record types, support processes, statuses, case teams, parent/child, merge, feed, and where automation hooks in. |
| 2 | Assignment, escalation & auto-response rules | The classic rule engines (one active rule per type, ordered entries, business hours) and how they coexist with Omni-Channel and Flow without fighting it. |
| 3 | Email-to-Case & Web-to-Case | Inbound channel plumbing: On-Demand Email-to-Case, routing addresses, threading, loop protection, the Web-to-Case daily cap, and when to use an API or a portal form instead. |
| 4 | Omni-Channel routing | Push-based work distribution: service channels, queue-based vs skills-based vs Omni-Channel Flow, routing configurations, presence, tab-based vs status-based capacity, and Omni Supervisor. |
| 5 | Entitlements, milestones & SLAs | Entitlement processes, versioned milestones, success, warning and violation actions, business hours, stopping the clock, and why entitlement and milestone completion need automation. |
| 6 | Lightning Knowledge | The single Knowledge object with record types, article lifecycle (draft, published, archived, versions, translations), data categories, channels and visibility. |
| 7 | Service Console & macros | The agent workspace: console navigation, split view, utility bar, case feed actions, quick text, macros and bulk macros, and Dynamic Forms. |
| 8 | Messaging & digital engagement | Messaging for In-App and Web plus enhanced third-party channels (WhatsApp, SMS, Messenger, Apple Messages for Business), sessions vs conversations, and the retirement of legacy Chat. |
| 9 | Service Cloud Voice | Native telephony in the console: Amazon Connect-based vs partner telephony, the VoiceCall object, real-time transcription, and voice in Omni-Channel. |
| 10 | AI for service | Predictive AI (case classification, article and reply recommendations), generative AI (service replies, work summaries), bots vs Agentforce for Service, the Trust Layer, and how to measure deflection. |
| 11 | Self-service via Experience Cloud | Help-centre portals: templates, licence choice (Customer Community vs Plus), sharing sets, guest-user security, case deflection and embedded messaging. |
| 12 | Field Service (overview) | Case → Work Order → Service Appointment; resources, territories, operating hours, scheduling policies, the dispatcher console and the mobile app. |
| 13 | Service analytics | Operational vs strategic metrics (AHT, FCR, backlog, SLA attainment, CSAT, deflection): standard reports, Omni-Channel report types, CRM Analytics, field history. |
| 14 | Case data volume, archiving & sharing at scale | LDV for Case: selectivity, skinny tables, ownership and parent skew, sharing recalculation, and archive options (Salesforce Archive, Big Objects, off-platform + Salesforce Connect). |

### 4.2 Implementations (5 realistic composites, each with all 7 tabs)

Every implementation includes a landscape diagram, a data-model ERD, **at least 4 integrations** with a pattern rationale, **at least 3 decisions** with trade-offs, and a talk track.

1. **Telecom contact-centre modernisation.** A mobile and broadband operator replaces a legacy CRM plus a separate CTI with Service Cloud, Service Cloud Voice (Amazon Connect), skills-based Omni-Channel and an archive strategy for a very high case volume.
   - *Integrations:* SCV caller-ID data dip (Remote Call-In) · BSS billing balance in the console (Request-Reply) · OSS network-outage feed → Platform Event → console banner (Remote Call-In + UI Update) · fault ticket to network fault management (Fire-and-Forget) · closed-case archive to the data lake, with read-back (Batch Sync + Data Virtualization)
   - *Decisions:* SCV vs Open CTI · skills-based Omni-Channel Flow vs queue-based · archive target · Person Accounts vs Account/Contact
2. **Retail bank complaints management.** Complaints are logged in any channel, tracked against regulator-mandated response deadlines, with full audit, Shield, and a core-banking integration.
   - *Integrations:* core-banking customer and account lookup (Request-Reply) · transaction history (Data Virtualization) · redress payment instruction (Fire-and-Forget, idempotent, with callback) · regulatory MI extract (Batch Sync) · letter generation (Fire-and-Forget)
   - *Decisions:* industry complaint data model vs custom on Case [verify FSC complaint feature naming] · regulatory clock design (business days; when stopping the clock is *not* allowed) · deterministic vs probabilistic encryption · one case per complaint vs per product
3. **Insurance claims service.** A policyholder portal on Experience Cloud handles FNOL, claim status and document upload. MuleSoft connects to the claims core, and the claims system remains the system of record.
   - *Integrations:* FNOL submission (Request-Reply) · claim status events from the core (Remote Call-In) · policy lookup (Data Virtualization) · documents to the enterprise DMS with malware scanning (Fire-and-Forget) · e-signature callback (Remote Call-In)
   - *Decisions:* system of record for claims · Salesforce Files vs external DMS · Customer Community vs Plus · API-led (System/Process/Experience) vs point-to-point
4. **D2C retail omnichannel service.** Messaging (web, in-app, WhatsApp), an ERP/OMS integration for order and returns, and Agentforce deflection for "where is my order" and returns, built for seasonal peaks.
   - *Integrations:* order status (Request-Reply via cached Experience API) · return and refund creation (Fire-and-Forget + callback) · carrier tracking webhooks (Remote Call-In) · customer profile unification into Data 360 [verify current naming] (Batch Sync / streaming) · product catalogue (Data Virtualization)
   - *Decisions:* agent deflection scope and guardrails · live API vs replicated order objects · peak staffing model (BPO surge, licences) · channel mix
5. **Utilities / manufacturing asset service.** IoT asset alerts arrive as Platform Events and are correlated into a single Case per incident, which then becomes a Field Service work order that is scheduled and dispatched.
   - *Integrations:* IoT anomaly → Platform Event via Pub/Sub API (Remote Call-In) · EAM/ERP asset master sync (Batch Sync) · work completion back to EAM (Fire-and-Forget) · spare-parts availability (Request-Reply) · GIS asset location (Data Virtualization)
   - *Decisions:* where alert correlation happens (stream/middleware vs Salesforce) · Platform Events vs direct REST case insert · Field Service vs EAM-native work management · asset hierarchy modelling

### 4.3 Interview questions (25 Service Cloud questions)

Every question carries a model answer, key points to hit, red-flag answers and **at least 2 follow-ups with answers**. ★ marks the 5 must-prepare questions.

| ID | ★ | Type | Difficulty | Question | One-line summary |
|---|---|---|---|---|---|
| SC-Q01 | ★ | Scenario | Intermediate | Walk me through a Service Cloud implementation you architected end to end. | Structured 2-minute walk-through: context → landscape → key decisions → outcomes → what you'd change. |
| SC-Q02 | ★ | Conceptual | Intermediate | Queue-based vs skills-based routing in Omni-Channel: how do they work and when do you choose each? | Mechanics, capacity, skills timeout, Omni-Channel Flow, and a hybrid recommendation. |
| SC-Q03 | ★ | Conceptual | Intermediate | How do entitlements, entitlement processes and milestones enforce SLAs, and how do you pause the clock? | Process versions, milestone actions, business hours, `IsStopped`, completion automation. |
| SC-Q04 | ★ | Conceptual | Intermediate | How does Email-to-Case work end to end, covering routing addresses, threading, limits and loops? | On-Demand Email-to-Case, header- and token-based threading, daily limits, loop protection. |
| SC-Q05 | ★ | Trade-off | Advanced | You have tens of millions of closed cases and the console is slowing down. What's your data volume and archiving strategy? | Diagnose first; selectivity, skew, retention policy; compare the three archive options. |
| SC-Q06 | | Conceptual | Foundation | Walk me through the Case lifecycle. How would you design statuses, record types and support processes? | Few, meaningful statuses that drive SLAs and reporting, not one per team. |
| SC-Q07 | | Conceptual | Advanced | Tab-based vs status-based capacity: when does status-based capacity matter? | Long-running work (email cases on hold) that shouldn't block an agent's capacity. |
| SC-Q08 | | Conceptual | Intermediate | How do data categories control Knowledge visibility, and how is that different from record sharing? | Category visibility combined with channels vs record-level sharing; common traps. |
| SC-Q09 | | Scenario | Intermediate | Assignment rules, escalation rules, Omni-Channel and Flow all route work. How do you stop them fighting each other? | One routing owner per channel; a documented order of execution. |
| SC-Q10 | | Scenario | Advanced | Cases sit in queues while agents show as Available. How do you diagnose it? | Presence configuration, capacity, routing configuration, skills mismatch, push timeout, Supervisor. |
| SC-Q11 | | Scenario | Intermediate | SLA breaches spiked the week after go-live. How do you investigate? | Business hours, entitlement population, process versions, milestone completion automation. |
| SC-Q12 | | Scenario | Intermediate | An auto-reply loop created thousands of cases overnight. Contain it and prevent it recurring. | Deactivate the address/rule, loop settings, mass clean-up with hard delete considerations. |
| SC-Q13 | | Scenario | Intermediate | The bot's containment is low and customers abandon. What do you change? | Intent coverage, grounding, handoff with context, measuring true deflection. |
| SC-Q14 | | Design | CTA | Design a multi-channel contact centre for ~2,000 agents (voice, messaging, email) on Service Cloud. | Channels → routing → capacity → workspace → knowledge → analytics → LDV → DevOps. |
| SC-Q15 | | Design | Advanced | Design a self-service portal for millions of consumers, covering licensing, sharing and deflection. | Login-based Customer Community, sharing sets, guest security, deflection funnel. |
| SC-Q16 | | Design | Advanced | Design automatic case creation from IoT asset alerts without creating case storms. | Correlate upstream, Platform Events, idempotent upsert, case-per-incident. |
| SC-Q17 | | Design | Intermediate | Show order status and return eligibility from an ERP in the console. Design the integration. | Request-Reply via an Experience API with cache and timeout, vs virtualization vs replication. |
| SC-Q18 | | Trade-off | Advanced | Service Cloud Voice vs keeping existing telephony with Open CTI. | Native data model and transcription vs sunk cost, IVR migration and vendor lock-in. |
| SC-Q19 | | Trade-off | Intermediate | Flow vs Apex for high-volume case automation. | Bulkification, order of execution, testability, ownership, a hybrid pattern. |
| SC-Q20 | | Trade-off | Advanced | Agentforce agent vs scripted bot vs no bot for a given use case. | Determinism, risk, cost model [verify], data readiness, measurable deflection. |
| SC-Q21 | | Trade-off | Intermediate | Customer Community vs Customer Community Plus for a support portal. | Roles and sharing rules and reporting vs scale and cost; sharing sets. |
| SC-Q22 | | Design | Advanced | How do you protect regulated case data: encryption, monitoring and audit? | Shield Platform Encryption, Event Monitoring, Field Audit Trail, plus classic controls. |
| SC-Q23 | | CTA-board | CTA | CTA board: present a complaints solution with regulatory SLAs and defend your stop-the-clock design under challenge. | Where the regulation allows pausing, and how you prove it to an auditor. |
| SC-Q24 | | CTA-board | CTA | CTA board: two outsourced BPO vendors share one org. Prove vendor A can never see vendor B's cases. | OWD Private, role branches, queue membership, restriction rules, monitoring. |
| SC-Q25 | | CTA-board | CTA | CTA board: three business units want different service processes. Single org or multi-org? | Org strategy criteria, shared customer, governance, licensing, integration cost. |

Type mix: Scenario 6 · Conceptual 6 · Design 5 · Trade-off 5 · CTA-board 3.

---

## 5. Adding content manually (admin flow)

1. Open `/admin/login`, enter the password, and receive a signed HttpOnly cookie (`SameSite=Lax`, `Secure` in production, 12-hour expiry).
2. **Dashboard** shows counts per cloud and the `[verify]` backlog.
3. **New / Edit** forms:
   - Markdown fields use a two-pane editor with a live preview (react-markdown with the same renderer as the read views).
   - Mermaid fields use a two-pane editor with a debounced `mermaid.parse` check and live render. **Save is blocked while a diagram fails to parse.**
   - Repeating children (key points, integrations, decisions, data entities, follow-ups) are add, remove and reorder lists inside the implementation and question forms. Integrations also get their own form, which picks the parent implementation.
4. Saving runs a Server Action: admin re-check → Zod validation → Prisma transaction → `revalidatePath` for the affected read pages. The new item appears immediately.
5. **Export** (`/admin/transfer`) downloads `architect-compass-export-<date>.json`, a bundle in exactly the same shape as `/content` files.
6. **Import** uploads a bundle, validates it, shows a dry-run diff (create / update / unchanged per slug), then applies it in one transaction. StudyProgress is never touched by import.
7. **DB → Git:** `npm run content:pull -- <bundle.json>` splits an export into `/content/<cloud>/*.json` so admin edits made in production can be committed (see D3).

### Adding a new cloud
Create `content/<slug>/cloud.json` (or use Admin → Clouds → New), add concept, implementation and question files, and run `npx prisma db seed`. No code changes are needed.

---

## 6. Hosting plan (Vercel + Postgres)

- **Database:** Neon Postgres installed from the Vercel Marketplace, which replaced the old "Vercel Postgres". Choose the Neon region nearest you and set the Vercel Functions region to match [verify region availability]. Optionally use Neon branching for Preview deployments.
- **Build:** `prisma generate && next build`. Migrations are **not** run automatically in the build. `prisma migrate deploy` is a deliberate step, and I'll ask before running it against any non-local database.
- **Connections:** the runtime uses the pooled URL with Prisma's Postgres/Neon driver adapter [verify the adapter choice at scaffold]. Migrations use the direct (unpooled) URL.
- **Read pages:** rendered on request (`export const dynamic = "force-dynamic"`), so `next build` never needs a database and admin saves show immediately (`revalidatePath` is still called). `robots: noindex` and an `X-Robots-Tag` header by default (D6). *Changed in Phase 2 from "static with on-demand revalidation": a personal app with one cloud doesn't need static generation, and static builds would need the production database at build time.*
- **Secrets:** set only in Vercel project settings. `.env` is gitignored and only `.env.example` is committed.

| Variable | Used by | Notes |
|---|---|---|
| `DATABASE_URL` | Runtime (pooled) | Neon integration provides it |
| `DATABASE_URL_UNPOOLED` | Prisma migrate / `prisma.config.ts` | Direct connection for migrations |
| `ADMIN_PASSWORD` | Login action | Long random passphrase |
| `ADMIN_SESSION_SECRET` | Cookie HMAC signing | ≥32 random bytes. Rotating it signs everyone out |
| `NEXT_PUBLIC_SITE_NAME` | UI (optional) | Defaults to "Architect Compass" |

---

## 7. Needs verification

These items are marked `[verify]` in PLAN.md or in the mockup's sample content. Each will be confirmed against current Salesforce Help, release notes or library docs before the seed content is finalised. Anything I can't confirm stays marked in the app.

Every inline `[verify]` marker in the mockup's sample content maps to one of the items below. The app's admin dashboard will show the live count.

### Phase 2 research status

Researched against current Salesforce Help, release notes and library docs during Phase 2. Items still marked `[verify]` in the content are listed live by `npm run check:content -- --list-verify` (34 markers at seed time).

| # | Status | Outcome |
|---|---|---|
| 1 | Resolved | Legacy Chat retired 14 Feb 2026. The replacement is Enhanced Chat (formerly Messaging for In-App and Web). |
| 2 | Resolved | Data Cloud is now Data 360. Service Cloud was briefly branded "Agentforce Service" (Oct 2025) and the name was reverted by Dreamforce '26; content uses "Service Cloud". |
| 3 | Resolved | FSC complaint management exists; detailed scope kept `[verify]` in implementation 2. |
| 4 | Partly | Four voice options confirmed: Partner Contact Center; PCC with Telephony from Amazon Connect; PCC with Amazon Connect (formerly SCV with Amazon Connect); Agentforce Contact Center. Partner list and licensing stay `[verify]`. |
| 5 | Partly | Einstein Bots: no end-of-life date announced; the Agentforce migration tool is beta. Pricing stays `[verify]`. |
| 6 | Resolved | Standard Omni-Channel retired in Summer '26; Enhanced is the only option. Flow action names stay `[verify]`. |
| 7 | Open | Kept `[verify]`. |
| 8 | Resolved | 5,000 per 24 h; excess requests queued as pending. |
| 9 | Resolved | Licences × 1,000, max 1,000,000 per day. Size and truncation details stay `[verify]`. |
| 10 | Resolved | Lightning threading (token plus headers) replaced Ref ID. |
| 11 | Resolved | 5 groups, 3 active, 100 categories, 5 levels; up to 8 categories per article. |
| 12 | **Corrected** | Field history: 20 fields, 18 months in the UI, 24 via API. Field Audit Trail: up to **200** fields, kept until deleted by policy (not "60 fields / 10 years"). |
| 13 | Resolved | Thresholds confirmed as stated. |
| 14 | Resolved | ~10,000 children per parent / records per owner kept as guidance. |
| 15 | Partly | Milestones do not auto-complete on case close; completion needs automation. New SLA-policy rules for applying entitlements kept `[verify]`. |
| 16 | Resolved | Up to 3 cases per merge, irreversible. |
| 17 | Open | Kept `[verify]`. |
| 18 | Open | Kept `[verify]`. |
| 19 | Resolved | FCA DISP 8 weeks; summary resolution by close of the 3rd business day; PSD2 15 / 35 business days. |
| 20 | Resolved | `src/proxy.ts`, Node runtime. |
| 21 | Resolved | All four points confirmed; `prisma.config.ts` carries the seed command. |
| 22 | Resolved | `mermaid.parse` works under jsdom once window/document globals are installed (DOMPurify needs them). |

Also confirmed: **Restriction Rules do not support Case**, so case visibility uses sharing, queues and record types (content corrected accordingly).

**Salesforce: product and naming**
1. Legacy Chat retirement date (believed to be February 2026) and that Messaging for In-App and Web is the replacement.
2. Whether "Data Cloud" is now marketed as "Data 360", and the current Agentforce product naming ("Agentforce for Service", "Agentforce Service Agent").
3. Financial Services Cloud complaint-management feature name and scope (used in implementation 2).
4. Current Service Cloud Voice options: Amazon Connect bundled vs bring-your-own Amazon Connect vs partner telephony, the list of partners, and licensing. Also whether voice calls can be routed through Omni-Channel in the chosen setup, and how transcripts feed conversation insights and generative features.
5. Agentforce pricing model (per conversation vs Flex Credits) and whether new standard Einstein Bots can still be created.
6. Whether Enhanced Omni-Channel is the default for new orgs, whether interruptible capacity requires it. Also which objects support status-based capacity, and the current names of the Omni-Channel Flow action that checks agent availability, and of the skills-based "secondary routing priority" feature.
7. Name of the Salesforce-provided Lambda for SCV data dips.

**Salesforce: limits and behaviour**
8. Web-to-Case: 5,000 cases per 24 hours; over-limit requests queued and processed when the limit resets.
9. On-Demand Email-to-Case daily limit (user licences × 1,000, capped at 1,000,000), the maximum email size (25 MB), and body truncation size. Also the retirement status of the legacy on-premise Email-to-Case agent, and the built-in email loop-protection settings.
10. Email threading: legacy Ref ID retired in favour of Lightning threading (header-based plus token), and the release in which it happened.
11. Knowledge data categories: 5 category groups (3 active), 100 categories per group, 5 levels.
12. Field history tracking: 20 fields per object as standard, 18-month retention (24 via API); Field Audit Trail up to 60 fields per object and 10 years.
13. Query selectivity thresholds (standard index 30% of the first 1M then 15%, capped at 1M; custom index 10% / 5%, capped at 333,333).
14. Data skew guidance: about 10,000 child records per parent / records per owner.
15. Whether milestones can now be auto-completed declaratively, or still need Flow/Apex on `CaseMilestone.CompletionDate`. Also the exact `CaseMilestone` field names used in SLA reporting.
16. Case merge limit (up to 3 cases at a time) and merge behaviour in Lightning. Also how macros are shared with teams (folders vs record sharing).
17. Salesforce Archive product: current availability, licensing, and whether archived data stays queryable.
18. Platform Event publish and delivery allocations for high-volume events (implementation 5).

**Regulatory examples (implementation 2)**
19. UK FCA DISP: 8-week final response, and the 3-business-day summary resolution communication. PSD2 payment complaints: 15 business days (35 in exceptional cases). These are used only as an illustrative jurisdiction (see D7).

**Stack**
20. Next.js 16 renamed `middleware.ts` to `proxy.ts`.
21. Prisma 7: `prisma-client` generator, `prisma.config.ts` holding the datasource URL and seed command, driver adapters required, and `migrate dev` no longer seeding automatically.
22. Whether `mermaid.parse` runs headless under jsdom for every diagram type used (ERD, flowchart, sequence), or needs the mermaid-cli fallback.

---

## 8. Open decisions (with my recommendation)

| # | Decision | Options | Recommendation |
|---|---|---|---|
| **D1** | **How Phase 2 commands get run.** The shell I have on your Mac **cannot reach the npm registry or Docker Hub**: its network allowlist blocks them. It also can't delete files or run git cleanly until you grant permission. | (a) You widen my network allowlist (npm registry, Docker Hub, Prisma binaries) and grant delete permission for the project folder. (b) I write everything, and you run `npm install`, `docker compose up`, `prisma migrate dev` and the checks in your terminal, then paste the output. (c) A mix of both. | **(a)** if your org allows it, so I can produce the evidence myself. Otherwise **(b)**: I'll give you one copy-paste script that runs every check in order. |
| D2 | Framework versions | Latest stable (Next 16, Prisma 7) vs previous (Next 15, Prisma 6) | **Latest stable**, pinned exactly in `package.json`. I'll adjust the plan for any breaking changes found at scaffold. |
| D3 | Content source of truth | Git `/content` canonical vs DB canonical | **Git canonical.** Admin edits in production flow back via export → `content:pull` → commit. Seeding is an upsert, so it never wipes your progress. |
| D4 | Saving Practice Mode ratings on a public site | (a) Only when the admin cookie is present; visitors can practise without saving. (b) Browser localStorage only. | **(a)**: progress lives in Postgres and syncs across your devices, and strangers can't write to it. |
| D5 | Admin session mechanism | Signed cookie (`ADMIN_SESSION_SECRET`) vs HTTP Basic Auth | **Signed cookie.** It gives a proper logout, works with Server Actions, and needs no browser prompt. |
| D6 | Search-engine indexing of the public read pages | Indexable vs `noindex` | **`noindex`**. These are personal prep notes, and some answers stay marked `[verify]`. |
| D7 | Jurisdiction for the regulatory examples | Jurisdiction-neutral with UK FCA as the worked example vs India (RBI) vs both | **Neutral with an FCA example.** It's the most commonly cited in global SI interviews. Tell me if you mostly interview for Indian BFSI clients and I'll switch to RBI. |
| D8 | Diagram validation in CI | `mermaid.parse` under jsdom vs `@mermaid-js/mermaid-cli` (headless Chromium) | **jsdom**: it's light and fast. Fall back to mermaid-cli only if a diagram type won't parse headless. |
| D9 | Content file granularity | One file per entity (`concept.<slug>.json`) vs one file per type (`concepts.json`) | **One file per entity**, for small, reviewable Git diffs. |

---

## 9. Phase 2 deviations from this plan

- **Rendering:** request-time rendering (see section 6) instead of static generation.
- **Extra fields:** `Cloud.conceptMapMermaid`, `Concept.theme`, `Implementation.summary` and `InterviewQuestion.summary` (list-view text and grouping).
- **Implementation drafts:** the admin can save an implementation below the minimums (≥1 entity, ≥4 integrations, ≥3 decisions, talk track) and shows a completeness warning. Seeded implementations must be complete, and `check:seed` enforces it. Integrations are edited in their own form.
- **Lint rule:** `@typescript-eslint/no-unused-vars` allows ignored rest siblings and `_`-prefixed arguments.
- **Content:** 14 concepts, 5 implementations and 25 questions (5 must-prepare).
- **Cloud introduction:** `Cloud.introduction` (Markdown) renders as a "Start here" section on each cloud page.
- **Salesforce Core section:** `Cloud.kind` (`PRODUCT` | `CORE`) lets platform tracks reuse the cloud pages. Tracks (all built): Apex & triggers, Integration & data, Identity & SSO, Security design, Automation. Core tracks have smaller seed-check minimums and no implementations requirement.
- **Brand:** the public name is **Cloud Casebook** (logo: an open casebook inside a cloud, with a bookmark for must-prepare items). Internal identifiers (project folder, database name `architect_compass`, Docker service) keep their original names so existing local setups keep working.
