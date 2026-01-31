/*
  Warnings:

  - You are about to drop the column `permissions` on the `VaultAccess` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "VaultAccess" DROP COLUMN "permissions";

-- DropEnum
DROP TYPE "VaultPermission";
