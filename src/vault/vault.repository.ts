import { Injectable } from '@nestjs/common';
import { CreateVaultDto } from './dto/createVault.dto';
import { UpdateVaultDto } from './dto/updateVault.dto';
import { VaultRole } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { CursorIdentifierDto } from '../common/dto/cursor.dto';

@Injectable()
export class VaultRepository {
  constructor(
    private readonly prisma: TransactionHost<
      TransactionalAdapterPrisma<PrismaService>
    >,
  ) {}

  async createVault(createVaultDto: CreateVaultDto) {
    const { name, description, items } = createVaultDto;
    return this.prisma.tx.vault.create({
      data: {
        name,
        description,
        items: {
          create: items,
        },
      },
      include: { items: true },
    });
  }

  async updateVault(
    vaultId: string,
    updateVaultDto: Omit<UpdateVaultDto, 'items'>,
  ) {
    const { name, description } = updateVaultDto;
    return this.prisma.tx.vault.update({
      where: { id: vaultId },
      data: {
        name,
        description,
      },
    });
  }
  async deleteVault(vaultId: string) {
    return this.prisma.tx.vault.delete({
      where: { id: vaultId },
    });
  }

  async deleteVaultItemsByVaultId(vaultId: string) {
    return this.prisma.tx.vaultItem.deleteMany({
      where: { vaultId },
    });
  }

  async addVaultItems(vaultId: string, items: CreateVaultDto['items']) {
    const itemsToCreate = items.map((item) => ({
      ...item,
      vaultId,
    }));
    return this.prisma.tx.vaultItem.createMany({
      data: itemsToCreate,
    });
  }

  async createVaultAccessEntry(
    vaultId: string,
    userId: string,
    role: VaultRole,
  ) {
    return this.prisma.tx.vaultAccess.create({
      data: {
        vaultId,
        userId,
        role,
      },
    });
  }

  async getVaultAccessEntry(vaultId: string, userId: string) {
    return this.prisma.tx.vaultAccess.findUnique({
      where: {
        vaultId_userId: {
          vaultId,
          userId,
        },
      },
    });
  }

  async getNonMembersByVaultId(
    vaultId: string,
    cursorDto: CursorIdentifierDto,
  ) {
    const { cursor, limit, identifier } = cursorDto;
    return this.prisma.tx.user.findMany({
      where: {
        NOT: {
          accessControls: {
            some: {
              vaultId,
            },
          },
        },
        ...(identifier && {
          OR: [
            { email: { contains: identifier, mode: 'insensitive' } },
            { name: { contains: identifier, mode: 'insensitive' } },
            { username: { contains: identifier, mode: 'insensitive' } },
          ],
        }),
      },
      take: limit,
      ...(cursor && { cursor: { id: cursor } }),
    });
  }

  async getVaultById(vaultId: string) {
    return this.prisma.tx.vault.findUnique({
      where: { id: vaultId },
      include: { items: true },
    });
  }

  async getUserVaults(userId: string, cursorDto: CursorIdentifierDto) {
    const { cursor, limit, identifier } = cursorDto;
    return this.prisma.tx.vault.findMany({
      where: {
        accessControls: {
          some: {
            userId,
          },
        },
        ...(identifier && {
          name: { contains: identifier, mode: 'insensitive' },
          description: { contains: identifier, mode: 'insensitive' },
        }),
      },
      take: limit,
      ...(cursor && { cursor: { id: cursor } }),
    });
  }

  async getMembersByVaultId(vaultId: string, cursorDto: CursorIdentifierDto) {
    const { cursor, limit, identifier } = cursorDto;
    return this.prisma.tx.user.findMany({
      where: {
        accessControls: {
          some: {
            vaultId,
          },
        },
        ...(identifier && {
          OR: [
            { email: { contains: identifier, mode: 'insensitive' } },
            { name: { contains: identifier, mode: 'insensitive' } },
            { username: { contains: identifier, mode: 'insensitive' } },
          ],
        }),
      },
      take: limit,
      ...(cursor && { cursor: { id: cursor } }),
      include: {
        accessControls: {
          where: {
            vaultId,
          },
        },
      },
    });
  }

  async removeVaultAccessEntry(vaultId: string, userId: string) {
    return this.prisma.tx.vaultAccess.delete({
      where: {
        vaultId_userId: {
          vaultId,
          userId,
        },
      },
    });
  }
}
