import type { CloudContent, ConceptContent, ImplementationContent, IntegrationContent, QuestionContent } from "@/lib/content/schema";

export const newCloud = (): CloudContent => ({
  slug: "",
  name: "",
  summary: "",
  introduction: "",
  status: "ACTIVE",
  kind: "PRODUCT",
  accent: "indigo",
  order: 0,
  conceptMapMermaid: null,
});

export const newConcept = (order: number): ConceptContent => ({
  slug: "",
  title: "",
  summary: "",
  theme: "",
  order,
  simpleExplanation: "",
  analogy: "",
  example: "",
  diagramMermaid: "flowchart LR\n  A[Start] --> B[Next step]",
  keyPoints: [],
  limitsAndGotchas: "",
  interviewAngle: "",
  tags: [],
  followUps: [],
});

export const newImplementation = (order: number): Omit<ImplementationContent, "integrations"> => ({
  slug: "",
  title: "",
  summary: "",
  industry: "",
  scale: "Illustrative design parameters: ",
  isComposite: true,
  order,
  problemStatement: "",
  businessContext: "",
  solution: "",
  landscapeDiagramMermaid: "flowchart LR\n  U[Users] --> SF[Salesforce]\n  SF <--> MW[Middleware]\n  MW <--> SOR[(System of record)]",
  dataModelDiagramMermaid: "erDiagram\n  ACCOUNT ||--o{ CASE : raises",
  securityAndSharing: "",
  ldvAndPerformance: "",
  governanceAndDevOps: "",
  outcomesMetrics: "",
  lessonsLearned: "",
  tags: [],
  dataEntities: [],
  decisions: [],
  talkTrack: null,
});

export const newIntegration = (): IntegrationContent => ({
  name: "",
  sourceSystem: "",
  targetSystem: "",
  pattern: "REQUEST_REPLY",
  patternRationale: "",
  direction: "OUTBOUND",
  protocolOrApi: "",
  middleware: null,
  frequencyVolume: "",
  errorHandlingRetry: "",
  securityAuth: "",
});

export const newQuestion = (slug: string, order: number): QuestionContent => ({
  slug,
  type: "CONCEPTUAL",
  difficulty: "INTERMEDIATE",
  mustPrepare: false,
  order,
  question: "",
  summary: "",
  modelAnswer: "",
  keyPointsToHit: [],
  redFlagAnswers: [],
  followUps: [
    { followUp: "", answer: "" },
    { followUp: "", answer: "" },
  ],
  tags: [],
  implementation: null,
  concept: null,
});

/** Suggests the next question slug in the "<prefix>-qNN" pattern used by a cloud. */
export function nextQuestionSlug(existing: string[], fallbackPrefix: string): { slug: string; order: number } {
  let prefix = fallbackPrefix;
  let max = 0;
  for (const s of existing) {
    const m = /^(.*)-q(\d+)$/.exec(s);
    if (m?.[1] && m[2]) {
      prefix = m[1];
      max = Math.max(max, Number(m[2]));
    }
  }
  const n = max + 1;
  return { slug: `${prefix}-q${String(n).padStart(2, "0")}`, order: n };
}
