-- CreateEnum
CREATE TYPE "CloudKind" AS ENUM ('PRODUCT', 'CORE');

-- AlterTable
ALTER TABLE "Cloud" ADD COLUMN     "kind" "CloudKind" NOT NULL DEFAULT 'PRODUCT';
