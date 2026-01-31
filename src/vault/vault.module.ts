import { Module } from '@nestjs/common';
import { VaultService } from './vault.service';
import { VaultController } from './vault.controller';
import { VaultRepository } from './vault.repository';
import { EncryptionModule } from '../encryption/encryption.module';

@Module({
  imports: [EncryptionModule],
  providers: [VaultService, VaultRepository],
  controllers: [VaultController],
})
export class VaultModule {}
