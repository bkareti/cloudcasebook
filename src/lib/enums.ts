// Enum values shared by server and client code. They mirror the Prisma enums in
// prisma/schema.prisma, so client components never import the generated client.

export const CLOUD_STATUSES = ["ACTIVE", "PLANNED"] as const;
export type CloudStatusValue = (typeof CLOUD_STATUSES)[number];

/** PRODUCT = a Salesforce cloud (Service, Sales…). CORE = a platform track shown under "Salesforce Core". */
export const CLOUD_KINDS = ["PRODUCT", "CORE"] as const;
export type CloudKindValue = (typeof CLOUD_KINDS)[number];
export const CLOUD_KIND_LABEL: Record<CloudKindValue, string> = { PRODUCT: "Cloud", CORE: "Salesforce Core track" };

export const ENTITY_KINDS = ["STANDARD", "CUSTOM", "BIG_OBJECT", "EXTERNAL_OBJECT", "PLATFORM_EVENT"] as const;
export type EntityKindValue = (typeof ENTITY_KINDS)[number];

export const INTEGRATION_PATTERNS = [
  "REQUEST_REPLY",
  "FIRE_AND_FORGET",
  "BATCH_DATA_SYNC",
  "REMOTE_CALL_IN",
  "UI_UPDATE",
  "DATA_VIRTUALIZATION",
] as const;
export type IntegrationPatternValue = (typeof INTEGRATION_PATTERNS)[number];

export const DIRECTIONS = ["INBOUND", "OUTBOUND", "BIDIRECTIONAL"] as const;
export type DirectionValue = (typeof DIRECTIONS)[number];

export const QUESTION_TYPES = ["SCENARIO", "CONCEPTUAL", "DESIGN", "TRADE_OFF", "CTA_BOARD"] as const;
export type QuestionTypeValue = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["FOUNDATION", "INTERMEDIATE", "ADVANCED", "CTA"] as const;
export type DifficultyValue = (typeof DIFFICULTIES)[number];

export const PROGRESS_ENTITIES = ["CONCEPT", "IMPLEMENTATION", "QUESTION"] as const;
export type ProgressEntityValue = (typeof PROGRESS_ENTITIES)[number];

export const PATTERN_INFO: Record<IntegrationPatternValue, { label: string; full: string; help: string }> = {
  REQUEST_REPLY: {
    label: "Request and Reply",
    full: "Remote Process Invocation — Request and Reply",
    help: "Salesforce calls out and waits for the response before continuing. Use it when the user or process needs the answer now. Mind callout timeouts and governor limits.",
  },
  FIRE_AND_FORGET: {
    label: "Fire and Forget",
    full: "Remote Process Invocation — Fire and Forget",
    help: "Salesforce sends a message and doesn't wait for it to be processed. Use it when the transaction mustn't depend on the remote system. You need acknowledgement, a callback and retries.",
  },
  BATCH_DATA_SYNC: {
    label: "Batch Data Synchronization",
    full: "Batch Data Synchronization",
    help: "Scheduled bulk movement of data in either direction. Use it for large volumes with no real-time need. Plan reconciliation and processing windows.",
  },
  REMOTE_CALL_IN: {
    label: "Remote Call-In",
    full: "Remote Call-In",
    help: "An external system creates, reads, updates or deletes Salesforce data through APIs or events. Use it when the external system owns the trigger.",
  },
  UI_UPDATE: {
    label: "UI Update on Data Changes",
    full: "UI Update Based on Data Changes",
    help: "The Salesforce UI reflects changes without a manual refresh, for example Platform Events or Change Data Capture via empApi. Use it when users must see changes as they happen.",
  },
  DATA_VIRTUALIZATION: {
    label: "Data Virtualization",
    full: "Data Virtualization",
    help: "Data stays in the external system and is read in real time, for example Salesforce Connect external objects. Use it when data is needed in context but shouldn't be copied.",
  },
};

export const QUESTION_TYPE_LABEL: Record<QuestionTypeValue, string> = {
  SCENARIO: "Scenario",
  CONCEPTUAL: "Conceptual",
  DESIGN: "Design",
  TRADE_OFF: "Trade-off",
  CTA_BOARD: "CTA board",
};

export const DIFFICULTY_LABEL: Record<DifficultyValue, string> = {
  FOUNDATION: "Foundation",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  CTA: "CTA",
};

export const DIFFICULTY_LEVEL: Record<DifficultyValue, number> = {
  FOUNDATION: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
  CTA: 4,
};

export const ENTITY_KIND_LABEL: Record<EntityKindValue, string> = {
  STANDARD: "Standard",
  CUSTOM: "Custom",
  BIG_OBJECT: "Big object",
  EXTERNAL_OBJECT: "External object",
  PLATFORM_EVENT: "Platform event",
};

export const DIRECTION_LABEL: Record<DirectionValue, string> = {
  INBOUND: "Inbound",
  OUTBOUND: "Outbound",
  BIDIRECTIONAL: "Bidirectional",
};

export const CONFIDENCE_LABEL = ["Not rated", "Not yet", "Shaky", "Getting there", "Solid", "Interview-ready"] as const;
