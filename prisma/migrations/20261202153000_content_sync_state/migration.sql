-- CreateTable
CREATE TABLE "ContentSyncState" (
    "key" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentSyncState_pkey" PRIMARY KEY ("key")
);
