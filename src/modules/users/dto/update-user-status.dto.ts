import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UpdateUserStatusDto {
  @ApiProperty({ enum: ['active', 'locked', 'deactivated'] })
  @IsIn(['active', 'locked', 'deactivated'])
  status!: 'active' | 'locked' | 'deactivated';
}
