# Adding a cloud or Core track: content guide

Use this guide with **`cloud-import-template.json`** in the same folder. The template is a small, valid bundle (a *Sample Cloud* using Experience Cloud-style content): one cloud, one concept, one implementation and one question. Copy it, **change the slugs and names to your new cloud**, replace the content, add more items, and import it.

> The sample uses `sample-…` slugs on purpose. Importing a bundle **updates any existing item with the same slug**, so never reuse slugs from clouds already in the app unless you mean to overwrite them.

---

## 1. Three ways to add content

| Way | Best for | How |
|---|---|---|
| **A. Import a JSON bundle** (recommended for a new cloud) | Preparing a whole cloud offline (by hand or with AI), then loading it in one go | **Admin → Export / import → choose file → Dry run** (shows new / changed / unchanged) **→ Apply** |
| **B. Admin forms** | Adding or fixing a few items | **Admin → Clouds / Concepts / Implementations / Integrations / Questions → New**. Mermaid and Markdown preview as you type. |
| **C. Files in `/content`** | Keeping content in Git (the canonical copy) | Put the bundle in the project and run `npm run content:pull -- templates/my-cloud.json`, which writes `content/<cloud>/…` files. Then `npm run check:content` and `npx prisma db seed`. |

**Keep Git as the source of truth.** After importing (A) or editing in the admin (B), export from **Admin → Export / import → Download JSON**, run `npm run content:pull -- <export file>`, review the diff and commit. Otherwise the next `db seed` from Git won't include your changes. Seeding never deletes database content unless you pass `--prune`.

---

## 2. File structure

```json
{
  "version": 1,
  "tags":   [ { "slug": "...", "label": "..." } ],
  "clouds": [
    {
      "cloud":           { ... },
      "concepts":        [ { ... } ],
      "implementations": [ { ... } ],
      "questions":       [ { ... } ]
    }
  ]
}
```

- **Every tag used anywhere in the file must be listed in `tags`.** That includes existing tags such as `portal` or `security`. The import rejects unknown tags.
- **Slugs** are lowercase-kebab-case (`lwr-vs-aura-sites`), unique within the cloud. Re-importing the same slug **updates** that item.
- **Unknown fields are rejected** (typos fail loudly instead of being ignored).
- Markdown is allowed in long text fields: tables, lists, bold, code blocks, and `[verify]` markers.

---

## 3. Field reference

### Cloud (`cloud`)

| Field | Required | Values and notes |
|---|---|---|
| `slug` | ✔ | e.g. `experience-cloud`. Becomes the URL `/clouds/experience-cloud`. |
| `name` | ✔ | Display name. |
| `summary` | ✔ | One or two sentences shown on cards and the cloud page. |
| `introduction` | | Markdown "Start here" section: what it is, analogy, four audiences, when you need it, examples, misconceptions. |
| `status` | | `ACTIVE` or `PLANNED` (default `ACTIVE`). Use **`PLANNED` while it's incomplete**; the seed check only enforces minimums on `ACTIVE` clouds. |
| `kind` | | `PRODUCT` (shown under **Clouds**) or `CORE` (shown under **Salesforce Core**). |
| `accent` | | Free label, e.g. `sky`. |
| `order` | | Sort order in the sidebar (Service 1, Sales 2, Core tracks 101+). |
| `conceptMapMermaid` | | A Mermaid `mindmap` of the concepts (see section 5). |

### Concept (`concepts[]`)

| Field | Required | Notes |
|---|---|---|
| `slug`, `title`, `summary` | ✔ | |
| `theme` | | Groups concepts on the cloud page (e.g. "Access", "Identity"). |
| `order` | | Order within the cloud. |
| `simpleExplanation` | ✔ | Markdown. Plain-language explanation; tables welcome. |
| `analogy` | ✔ | One everyday analogy. |
| `example` | ✔ | A realistic example; code blocks allowed. |
| `diagramMermaid` | | Mermaid diagram (flowchart, sequence, ER, state, mindmap). |
| `keyPoints` | ✔ | List of strings, at least 1 (aim for 5–6). |
| `limitsAndGotchas` | ✔ | Markdown list of limits and traps. Mark uncertain numbers `[verify]`. |
| `interviewAngle` | ✔ | How interviewers test this and how to answer. |
| `tags` | | Tag slugs (must be in the file's `tags`). |
| `followUps` | | List of `{ "followUp": "...", "answer": "..." }`; aim for 2. |

### Implementation (`implementations[]`)

| Field | Required | Notes |
|---|---|---|
| `slug`, `title`, `summary`, `industry` | ✔ | |
| `scale` | ✔ | Start with "Illustrative design parameters:". Never invent real customer names or statistics. |
| `isComposite` | | `true` (default). The app labels these as realistic composites. |
| `order` | | |
| `problemStatement`, `businessContext`, `solution` | ✔ | Markdown. |
| `landscapeDiagramMermaid` | ✔ | System landscape (flowchart). |
| `dataModelDiagramMermaid` | ✔ | ER diagram (`erDiagram`). |
| `securityAndSharing`, `ldvAndPerformance`, `governanceAndDevOps`, `outcomesMetrics`, `lessonsLearned` | ✔ | Markdown. |
| `tags` | | |
| `dataEntities[]` | | `objectName`, `kind` (`STANDARD` · `CUSTOM` · `BIG_OBJECT` · `EXTERNAL_OBJECT` · `PLATFORM_EVENT`), `keyFields` (list), `relationships`, `purpose`. |
| `integrations[]` | | `name`, `sourceSystem`, `targetSystem`, `pattern` (`REQUEST_REPLY` · `FIRE_AND_FORGET` · `BATCH_DATA_SYNC` · `REMOTE_CALL_IN` · `UI_UPDATE` · `DATA_VIRTUALIZATION`), `patternRationale`, `direction` (`INBOUND` · `OUTBOUND` · `BIDIRECTIONAL`), `protocolOrApi`, `middleware` (text or `null`), `frequencyVolume`, `errorHandlingRetry`, `securityAuth`. |
| `decisions[]` | | `title`, `context`, `decision`, `optionsConsidered` (≥2), `chosenOption` (**must exactly match one option**), `rationale`, `tradeoffs`. |
| `talkTrack` | | `{ "twoMinutePitch", "starStory", "whatIdDoDifferently" }` or `null`. |

An implementation counts as **complete** with **≥1 data entity, ≥4 integrations, ≥3 decisions and a talk track**. Incomplete ones import as drafts and show a warning.

### Question (`questions[]`)

| Field | Required | Values and notes |
|---|---|---|
| `slug` | ✔ | Convention: a cloud prefix plus a number, e.g. `ec-q01`. |
| `type` | ✔ | `SCENARIO` · `CONCEPTUAL` · `DESIGN` · `TRADE_OFF` · `CTA_BOARD` |
| `difficulty` | ✔ | `FOUNDATION` · `INTERMEDIATE` · `ADVANCED` · `CTA` |
| `mustPrepare` | | `true` for the must-prepare set (exactly 5 per active cloud). |
| `order` | | |
| `question` | ✔ | |
| `summary` | | One line shown in lists. |
| `modelAnswer` | ✔ | Markdown. |
| `keyPointsToHit` | ✔ | List, at least 1. |
| `redFlagAnswers` | ✔ | List, at least 1. |
| `followUps` | ✔ | **At least 2** `{ "followUp", "answer" }`. |
| `tags` | | |
| `implementation` | | Slug of an implementation **in the same cloud**, or `null`. |
| `concept` | | Slug of a concept **in the same cloud**, or `null`. |

---

## 4. Target size for a complete cloud

| | Cloud (`PRODUCT`) | Core track (`CORE`) |
|---|---|---|
| Concepts | ≥ 14, each with a diagram | ≥ 6 |
| Implementations | 5, each complete | optional |
| Questions | ≥ 20, all five types, **exactly 5** must-prepare | ≥ 10, 1–5 must-prepare |

Switch `status` to `ACTIVE` once these are met, then run `npm run check:seed`.

---

## 5. Mermaid tips (these break imports or rendering)

- In **sequence diagrams**, don't put a **semicolon** in message text; it ends the statement.
- **Quote labels** that contain parentheses, slashes or colons: `A["Save (not committed)"]`.
- Keep mind-map labels short (under ~35 characters).
- Check your diagrams at <https://mermaid.live> before importing; the admin forms also block saving invalid Mermaid.

---

## 6. Quality checklist

- [ ] Every claim you're not sure is current is marked `[verify]` (product names, limits, release dates).
- [ ] No invented customer names, statistics or limits; implementations are composites.
- [ ] Each concept has an analogy, an example and interview angle.
- [ ] Each implementation names systems of record, a pattern per integration and error handling.
- [ ] Each decision lists real alternatives and trade-offs.
- [ ] Each question has a model answer, key points, red flags and two follow-ups.

---

## 7. Preparing content with an AI assistant

Paste this guide and the template into Claude with a prompt such as:

> Using the attached template and guide, create an Cloud Casebook bundle for **Experience Cloud**: 14 concepts, 5 realistic composite implementations (different industries, each with ≥1 data entity, ≥4 integrations, ≥3 decisions and a talk track), and 20 interview questions covering all five types with exactly 5 must-prepare. Follow the field reference exactly, list every tag used in `tags`, mark uncertain facts `[verify]`, and keep `status` as `PLANNED`. Return one JSON file.

Then **dry-run the import** in the app before applying it.
