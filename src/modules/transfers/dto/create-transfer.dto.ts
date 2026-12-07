import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateTransferDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  source_account_id!: number;

  @ApiProperty({ example: '1024783456001234' })
  @Matches(/^\d{10,16}$/, { message: 'Account number must be 10–16 digits.' })
  recipient_account!: string;

  @ApiProperty({ example: 'Maria Santos' })
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  recipient_name!: string;

  @ApiPropertyOptional({ example: 'PALDO' })
  @Transform(trim)
  @IsOptional()
  @IsString()
  @Length(2, 100)
  recipient_bank?: string;

  @ApiProperty({ example: 1500 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(50000)
  amount!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  note?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  beneficiary_id?: number;
}
