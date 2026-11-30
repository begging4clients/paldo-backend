import { ApiProperty } from '@nestjs/swagger';
import { IsIn, Matches } from 'class-validator';

export class OpenAccountDto {
  @ApiProperty({ enum: ['savings', 'checking'] })
  @IsIn(['savings', 'checking'])
  account_type!: 'savings' | 'checking';
}

export class LookupDto {
  @ApiProperty({ example: '1024783456001234' })
  @Matches(/^\d{10,16}$/, { message: 'Account number must be 10–16 digits.' })
  account_number!: string;
}

export class UpdateAccountStatusDto {
  @ApiProperty({ enum: ['active', 'frozen', 'closed'] })
  @IsIn(['active', 'frozen', 'closed'])
  status!: 'active' | 'frozen' | 'closed';
}
