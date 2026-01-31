/*
  Warnings:

  - You are about to drop the column `ownerId` on the `Vault` table. All the data in the column will be lost.
  - Added the required column `role` to the `VaultAccess` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "VaultRole" AS ENUM ('OWNER', 'VIEWER');

-- DropForeignKey
ALTER TABLE "Vault" DROP CONSTRAINT "Vault_ownerId_fkey";

-- DropIndex
DROP INDEX "Vault_ownerId_idx";

-- AlterTable
ALTER TABLE "Vault" DROP COLUMN "ownerId";

-- AlterTable
ALTER TABLE "VaultAccess" ADD COLUMN     "role" "VaultRole" NOT NULL;
