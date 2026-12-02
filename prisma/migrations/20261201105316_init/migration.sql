-- CreateEnum
CREATE TYPE "CloudStatus" AS ENUM ('ACTIVE', 'PLANNED');

-- CreateEnum
CREATE TYPE "EntityKind" AS ENUM ('STANDARD', 'CUSTOM', 'BIG_OBJECT', 'EXTERNAL_OBJECT', 'PLATFORM_EVENT');

-- CreateEnum
CREATE TYPE "IntegrationPattern" AS ENUM ('REQUEST_REPLY', 'FIRE_AND_FORGET', 'BATCH_DATA_SYNC', 'REMOTE_CALL_IN', 'UI_UPDATE', 'DATA_VIRTUALIZATION');

-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('INBOUND', 'OUTBOUND', 'BIDIRECTIONAL');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('SCENARIO', 'CONCEPTUAL', 'DESIGN', 'TRADE_OFF', 'CTA_BOARD');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('FOUNDATION', 'INTERMEDIATE', 'ADVANCED', 'CTA');

-- CreateEnum
CREATE TYPE "ProgressEntity" AS ENUM ('CONCEPT', 'IMPLEMENTATION', 'QUESTION');

-- CreateTable
CREATE TABLE "Cloud" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" "CloudStatus" NOT NULL DEFAULT 'ACTIVE',
    "accent" TEXT NOT NULL DEFAULT 'indigo',
    "conceptMapMermaid" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cloud_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Concept" (
    "id" TEXT NOT NULL,
    "cloudId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT '',
    "simpleExplanation" TEXT NOT NULL,
    "analogy" TEXT NOT NULL,
    "example" TEXT NOT NULL,
    "diagramMermaid" TEXT,
    "keyPoints" TEXT[],
    "limitsAndGotchas" TEXT NOT NULL,
    "interviewAngle" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Concept_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Implementation" (
    "id" TEXT NOT NULL,
    "cloudId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "scale" TEXT NOT NULL,
    "isComposite" BOOLEAN NOT NULL DEFAULT true,
    "problemStatement" TEXT NOT NULL,
    "businessContext" TEXT NOT NULL,
    "solution" TEXT NOT NULL,
    "landscapeDiagramMermaid" TEXT NOT NULL,
    "dataModelDiagramMermaid" TEXT NOT NULL,
    "securityAndSharing" TEXT NOT NULL,
    "ldvAndPerformance" TEXT NOT NULL,
    "governanceAndDevOps" TEXT NOT NULL,
    "outcomesMetrics" TEXT NOT NULL,
    "lessonsLearned" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Implementation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataEntity" (
    "id" TEXT NOT NULL,
    "implementationId" TEXT NOT NULL,
    "objectName" TEXT NOT NULL,
    "kind" "EntityKind" NOT NULL,
    "keyFields" TEXT[],
    "relationships" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DataEntity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Integration" (
    "id" TEXT NOT NULL,
    "implementationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sourceSystem" TEXT NOT NULL,
    "targetSystem" TEXT NOT NULL,
    "pattern" "IntegrationPattern" NOT NULL,
    "patternRationale" TEXT NOT NULL,
    "direction" "Direction" NOT NULL,
    "protocolOrApi" TEXT NOT NULL,
    "middleware" TEXT,
    "frequencyVolume" TEXT NOT NULL,
    "errorHandlingRetry" TEXT NOT NULL,
    "securityAuth" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Integration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchitectureDecision" (
    "id" TEXT NOT NULL,
    "implementationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "context" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "optionsConsidered" TEXT[],
    "chosenOption" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "tradeoffs" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ArchitectureDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TalkTrack" (
    "id" TEXT NOT NULL,
    "implementationId" TEXT NOT NULL,
    "twoMinutePitch" TEXT NOT NULL,
    "starStory" TEXT NOT NULL,
    "whatIdDoDifferently" TEXT NOT NULL,

    CONSTRAINT "TalkTrack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InterviewQuestion" (
    "id" TEXT NOT NULL,
    "cloudId" TEXT NOT NULL,
    "implementationId" TEXT,
    "conceptId" TEXT,
    "slug" TEXT NOT NULL,
    "type" "QuestionType" NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "mustPrepare" BOOLEAN NOT NULL DEFAULT false,
    "question" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "modelAnswer" TEXT NOT NULL,
    "keyPointsToHit" TEXT[],
    "redFlagAnswers" TEXT[],
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InterviewQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FollowUpQuestion" (
    "id" TEXT NOT NULL,
    "questionId" TEXT,
    "conceptId" TEXT,
    "followUp" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FollowUpQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyProgress" (
    "id" TEXT NOT NULL,
    "entityType" "ProgressEntity" NOT NULL,
    "entityId" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL,
    "lastReviewed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewCount" INTEGER NOT NULL DEFAULT 1,
    "personalNotes" TEXT,

    CONSTRAINT "StudyProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ConceptToTag" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ConceptToTag_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_ImplementationToTag" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ImplementationToTag_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_InterviewQuestionToTag" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_InterviewQuestionToTag_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cloud_slug_key" ON "Cloud"("slug");

-- CreateIndex
CREATE INDEX "Concept_cloudId_order_idx" ON "Concept"("cloudId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Concept_cloudId_slug_key" ON "Concept"("cloudId", "slug");

-- CreateIndex
CREATE INDEX "Implementation_cloudId_order_idx" ON "Implementation"("cloudId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "Implementation_cloudId_slug_key" ON "Implementation"("cloudId", "slug");

-- CreateIndex
CREATE INDEX "DataEntity_implementationId_idx" ON "DataEntity"("implementationId");

-- CreateIndex
CREATE INDEX "Integration_implementationId_idx" ON "Integration"("implementationId");

-- CreateIndex
CREATE INDEX "ArchitectureDecision_implementationId_idx" ON "ArchitectureDecision"("implementationId");

-- CreateIndex
CREATE UNIQUE INDEX "TalkTrack_implementationId_key" ON "TalkTrack"("implementationId");

-- CreateIndex
CREATE INDEX "InterviewQuestion_cloudId_type_difficulty_idx" ON "InterviewQuestion"("cloudId", "type", "difficulty");

-- CreateIndex
CREATE UNIQUE INDEX "InterviewQuestion_cloudId_slug_key" ON "InterviewQuestion"("cloudId", "slug");

-- CreateIndex
CREATE INDEX "FollowUpQuestion_questionId_idx" ON "FollowUpQuestion"("questionId");

-- CreateIndex
CREATE INDEX "FollowUpQuestion_conceptId_idx" ON "FollowUpQuestion"("conceptId");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_slug_key" ON "Tag"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "StudyProgress_entityType_entityId_key" ON "StudyProgress"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "_ConceptToTag_B_index" ON "_ConceptToTag"("B");

-- CreateIndex
CREATE INDEX "_ImplementationToTag_B_index" ON "_ImplementationToTag"("B");

-- CreateIndex
CREATE INDEX "_InterviewQuestionToTag_B_index" ON "_InterviewQuestionToTag"("B");

-- AddForeignKey
ALTER TABLE "Concept" ADD CONSTRAINT "Concept_cloudId_fkey" FOREIGN KEY ("cloudId") REFERENCES "Cloud"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Implementation" ADD CONSTRAINT "Implementation_cloudId_fkey" FOREIGN KEY ("cloudId") REFERENCES "Cloud"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataEntity" ADD CONSTRAINT "DataEntity_implementationId_fkey" FOREIGN KEY ("implementationId") REFERENCES "Implementation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_implementationId_fkey" FOREIGN KEY ("implementationId") REFERENCES "Implementation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArchitectureDecision" ADD CONSTRAINT "ArchitectureDecision_implementationId_fkey" FOREIGN KEY ("implementationId") REFERENCES "Implementation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TalkTrack" ADD CONSTRAINT "TalkTrack_implementationId_fkey" FOREIGN KEY ("implementationId") REFERENCES "Implementation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewQuestion" ADD CONSTRAINT "InterviewQuestion_cloudId_fkey" FOREIGN KEY ("cloudId") REFERENCES "Cloud"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewQuestion" ADD CONSTRAINT "InterviewQuestion_implementationId_fkey" FOREIGN KEY ("implementationId") REFERENCES "Implementation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InterviewQuestion" ADD CONSTRAINT "InterviewQuestion_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpQuestion" ADD CONSTRAINT "FollowUpQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "InterviewQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FollowUpQuestion" ADD CONSTRAINT "FollowUpQuestion_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ConceptToTag" ADD CONSTRAINT "_ConceptToTag_A_fkey" FOREIGN KEY ("A") REFERENCES "Concept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ConceptToTag" ADD CONSTRAINT "_ConceptToTag_B_fkey" FOREIGN KEY ("B") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ImplementationToTag" ADD CONSTRAINT "_ImplementationToTag_A_fkey" FOREIGN KEY ("A") REFERENCES "Implementation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ImplementationToTag" ADD CONSTRAINT "_ImplementationToTag_B_fkey" FOREIGN KEY ("B") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_InterviewQuestionToTag" ADD CONSTRAINT "_InterviewQuestionToTag_A_fkey" FOREIGN KEY ("A") REFERENCES "InterviewQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_InterviewQuestionToTag" ADD CONSTRAINT "_InterviewQuestionToTag_B_fkey" FOREIGN KEY ("B") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Integrity rules Prisma cannot express in schema.prisma.
-- Appended to the initial migration by scripts/db-init.sh.
-- ---------------------------------------------------------------------------

-- A follow-up belongs to exactly one parent: an interview question or a concept.
ALTER TABLE "FollowUpQuestion"
  ADD CONSTRAINT "FollowUpQuestion_exactly_one_parent_chk"
  CHECK ((("questionId" IS NOT NULL)::int + ("conceptId" IS NOT NULL)::int) = 1);

-- Confidence is a 1-5 rating.
ALTER TABLE "StudyProgress"
  ADD CONSTRAINT "StudyProgress_confidence_range_chk"
  CHECK ("confidence" BETWEEN 1 AND 5);

-- An architecture decision's chosen option must be one of the options considered.
ALTER TABLE "ArchitectureDecision"
  ADD CONSTRAINT "ArchitectureDecision_chosen_in_options_chk"
  CHECK ("chosenOption" = ANY ("optionsConsidered"));
