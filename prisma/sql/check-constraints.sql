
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
