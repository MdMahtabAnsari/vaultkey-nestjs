import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { VaultItemDto } from './vaultItem.dto';

export class UpdateVaultDto {
  @ApiProperty({
    description: 'Name of the vault',
    example: 'Personal Vault',
    required: false,
  })
  @IsString()
  @IsOptional()
  readonly name?: string;

  @ApiProperty({
    description: 'Description of the vault',
    example: 'This vault contains personal passwords and notes.',
    required: false,
  })
  @IsString()
  @IsOptional()
  readonly description?: string;

  @ApiProperty({
    description: 'Array of vault items (key-value pairs)',
    type: [VaultItemDto],
    example: [
      { key: 'username', value: 'john_doe' },
      { key: 'password', value: 'SecurePass123!' },
    ],
    required: false,
  })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => VaultItemDto)
  readonly items?: VaultItemDto[];
}
