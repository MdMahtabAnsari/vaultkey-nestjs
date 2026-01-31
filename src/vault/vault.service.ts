import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { VaultRepository } from './vault.repository';
import { CreateVaultDto } from './dto/createVault.dto';
import { UpdateVaultDto } from './dto/updateVault.dto';
import { Transactional } from '@nestjs-cls/transactional';
import { EncryptionService } from '../encryption/encryption.service';
import { CursorIdentifierDto } from 'src/common/dto/cursor.dto';
import { VaultItem } from '../generated/prisma/client';

@Injectable()
export class VaultService {
  private readonly vaultMasterKey = process.env.VAULT_MASTER_KEY!;
  constructor(
    private readonly vaultRepository: VaultRepository,
    private readonly encryptionService: EncryptionService,
  ) {}

  private async encryptItems(items: CreateVaultDto['items']) {
    return Promise.all(
      items.map(async (item) => ({
        ...item,
        value: await this.encryptionService.encryptAES256GCM(
          item.value,
          this.vaultMasterKey,
        ),
      })),
    );
  }

  private async decryptItems(items: VaultItem[]) {
    return Promise.all(
      items.map(async (item) => ({
        ...item,
        value: await this.encryptionService.decryptAES256GCM(
          item.value,
          this.vaultMasterKey,
        ),
      })),
    );
  }
  @Transactional()
  async createVault(userId: string, createVaultDto: CreateVaultDto) {
    const encryptedItems = await this.encryptItems(createVaultDto.items);

    const vault = await this.vaultRepository.createVault({
      ...createVaultDto,
      items: encryptedItems,
    });
    await this.vaultRepository.createVaultAccessEntry(
      vault.id,
      userId,
      'OWNER',
    );
    return vault;
  }
  @Transactional()
  async updateVault(
    userId: string,
    vaultId: string,
    updateVaultDto: UpdateVaultDto,
  ) {
    const vaultAccess = await this.vaultRepository.getVaultAccessEntry(
      vaultId,
      userId,
    );
    if (!vaultAccess || vaultAccess.role !== 'OWNER') {
      throw new ForbiddenException(
        'You do not have permission to update this vault',
      );
    }
    const vault = await this.vaultRepository.updateVault(vaultId, {
      name: updateVaultDto.name,
      description: updateVaultDto.description,
    });
    if (updateVaultDto.items && updateVaultDto.items.length > 0) {
      const encryptedItems = await this.encryptItems(updateVaultDto.items);
      await this.vaultRepository.deleteVaultItemsByVaultId(vaultId);
      await this.vaultRepository.addVaultItems(vaultId, encryptedItems);
    }
    return vault;
  }

  async getNonMembersForVault(
    userId: string,
    vaultId: string,
    cursorDto: CursorIdentifierDto,
  ) {
    const { limit, identifier, cursor } = cursorDto;
    const vaultAccess = await this.vaultRepository.getVaultAccessEntry(
      vaultId,
      userId,
    );
    if (!vaultAccess || vaultAccess.role !== 'OWNER') {
      throw new ForbiddenException(
        'You do not have permission to view non-members for this vault',
      );
    }
    const nonMembers = await this.vaultRepository.getNonMembersByVaultId(
      vaultId,
      {
        limit: limit + 1,
        identifier,
        cursor,
      },
    );
    const nextCursor =
      nonMembers.length > limit ? nonMembers[limit].id : undefined;
    if (nextCursor) {
      nonMembers.pop();
    }
    return {
      users: nonMembers,
      nextCursor,
    };
  }

  async getVaultById(vaultId: string, userId: string) {
    const vaultAccess = await this.vaultRepository.getVaultAccessEntry(
      vaultId,
      userId,
    );
    if (!vaultAccess || vaultAccess.role !== 'OWNER') {
      throw new ForbiddenException(
        'You do not have permission to view this vault',
      );
    }
    const vault = await this.vaultRepository.getVaultById(vaultId);
    if (!vault) {
      throw new NotFoundException('Vault not found');
    }
    vault.items = await this.decryptItems(vault.items);
    return vault;
  }

  async getUserVaults(userId: string, cursorDto: CursorIdentifierDto) {
    const { limit, identifier, cursor } = cursorDto;
    const vaults = await this.vaultRepository.getUserVaults(userId, {
      limit: limit + 1,
      identifier,
      cursor,
    });
    const nextCursor = vaults.length > limit ? vaults[limit].id : undefined;
    if (nextCursor) {
      vaults.pop();
    }
    return {
      vaults,
      nextCursor,
    };
  }

  async getMembersForVault(
    userId: string,
    vaultId: string,
    cursorDto: CursorIdentifierDto,
  ) {
    const { limit, identifier, cursor } = cursorDto;
    const vaultAccess = await this.vaultRepository.getVaultAccessEntry(
      vaultId,
      userId,
    );
    if (!vaultAccess || vaultAccess.role !== 'OWNER') {
      throw new ForbiddenException(
        'You do not have permission to view non-members for this vault',
      );
    }
    const members = await this.vaultRepository.getMembersByVaultId(vaultId, {
      limit: limit + 1,
      identifier,
      cursor,
    });
    const nextCursor = members.length > limit ? members[limit].id : undefined;
    if (nextCursor) {
      members.pop();
    }
    return {
      users: members,
      nextCursor,
    };
  }

  async createVaultAccessEntry(
    ownerId: string,
    vaultId: string,
    targetUserId: string,
  ) {
    const vaultAccess = await this.vaultRepository.getVaultAccessEntry(
      vaultId,
      ownerId,
    );
    if (!vaultAccess || vaultAccess.role !== 'OWNER') {
      throw new ForbiddenException(
        'You do not have permission to view non-access users for this vault',
      );
    }
    return this.vaultRepository.createVaultAccessEntry(
      vaultId,
      targetUserId,
      'VIEWER',
    );
  }

  async removeVaultAccessEntry(
    ownerId: string,
    vaultId: string,
    targetUserId: string,
  ) {
    const vaultAccess = await this.vaultRepository.getVaultAccessEntry(
      vaultId,
      ownerId,
    );
    if (!vaultAccess || vaultAccess.role !== 'OWNER') {
      throw new ForbiddenException(
        'You do not have permission to view non-access users for this vault',
      );
    }
    return this.vaultRepository.removeVaultAccessEntry(vaultId, targetUserId);
  }

  async deleteVault(userId: string, vaultId: string) {
    const vaultAccess = await this.vaultRepository.getVaultAccessEntry(
      vaultId,
      userId,
    );
    if (!vaultAccess || vaultAccess.role !== 'OWNER') {
      throw new ForbiddenException(
        'You do not have permission to delete this vault',
      );
    }
    return this.vaultRepository.deleteVault(vaultId);
  }
}
