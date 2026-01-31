import {
  Controller,
  Post,
  Body,
  Param,
  Put,
  Get,
  Query,
  Delete,
} from '@nestjs/common';
import { VaultService } from './vault.service';
import { Roles, Session, type UserSession } from '@thallesp/nestjs-better-auth';
import { CreateVaultDto } from './dto/createVault.dto';
import { VaultParamsDto } from './dto/vaultParams.dto';
import { CursorIdentifierDto } from 'src/common/dto/cursor.dto';
import { VaultUserDto } from './dto/vaulltUser.dto';
import { UpdateVaultDto } from './dto/updateVault.dto';

@Controller('vault')
export class VaultController {
  constructor(private readonly vaultService: VaultService) {}

  @Post('/')
  @Roles(['admin'])
  async createVault(
    @Session() session: UserSession,
    @Body() createVaultDto: CreateVaultDto,
  ) {
    const userId = session.user.id;
    return this.vaultService.createVault(userId, createVaultDto);
  }

  @Put('/:id')
  @Roles(['admin'])
  async updateVault(
    @Session() session: UserSession,
    @Param() params: VaultParamsDto,
    @Body() updateVaultDto: UpdateVaultDto,
  ) {
    const userId = session.user.id;
    const vaultId = params.id;
    return this.vaultService.updateVault(userId, vaultId, updateVaultDto);
  }

  @Get('/:id/non-members')
  @Roles(['admin'])
  async getNonMembersUsers(
    @Session() session: UserSession,
    @Param() params: VaultParamsDto,
    @Query() cursorDto: CursorIdentifierDto,
  ) {
    const userId = session.user.id;
    const vaultId = params.id;
    return this.vaultService.getNonMembersForVault(userId, vaultId, cursorDto);
  }
  @Get('/:id')
  async getVaultById(
    @Param() params: VaultParamsDto,
    @Session() session: UserSession,
  ) {
    const userId = session.user.id;
    const vaultId = params.id;
    return this.vaultService.getVaultById(vaultId, userId);
  }

  @Get('/')
  async getUserVaults(
    @Session() session: UserSession,
    @Query() cursorDto: CursorIdentifierDto,
  ) {
    const userId = session.user.id;
    return this.vaultService.getUserVaults(userId, cursorDto);
  }
  @Get('/:id/members')
  @Roles(['admin'])
  async getMembers(
    @Session() session: UserSession,
    @Param() params: VaultParamsDto,
    @Query() cursorDto: CursorIdentifierDto,
  ) {
    const userId = session.user.id;
    const vaultId = params.id;
    return this.vaultService.getMembersForVault(userId, vaultId, cursorDto);
  }

  @Post('/access-entry')
  @Roles(['admin'])
  async createVaultAccessEntry(
    @Session() session: UserSession,
    @Body() vaultUserDto: VaultUserDto,
  ) {
    const ownerId = session.user.id;
    const { vaultId, userId } = vaultUserDto;
    return this.vaultService.createVaultAccessEntry(ownerId, vaultId, userId);
  }

  @Delete('/:vaultId/access-entry/:userId')
  @Roles(['admin'])
  async removeVaultAccessEntry(
    @Session() session: UserSession,
    @Param() vaultUserDto: VaultUserDto,
  ) {
    const ownerId = session.user.id;
    const { vaultId, userId } = vaultUserDto;
    return this.vaultService.removeVaultAccessEntry(ownerId, vaultId, userId);
  }

  @Delete('/:id')
  @Roles(['admin'])
  async deleteVault(
    @Session() session: UserSession,
    @Param() params: VaultParamsDto,
  ) {
    const userId = session.user.id;
    const vaultId = params.id;
    return this.vaultService.deleteVault(userId, vaultId);
  }
}
