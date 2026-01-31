import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UserParamsDto {
  @ApiProperty({
    description: 'String identifier of the user',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  readonly id: string;
}
