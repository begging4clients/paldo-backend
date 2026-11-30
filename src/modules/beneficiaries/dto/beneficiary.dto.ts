import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateBeneficiaryDto {
  @ApiProperty({ example: 'Maria Santos' })
  @IsString()
  @Length(2, 100)
  name!: string;

  @ApiPropertyOptional({ example: 'Mom' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nickname?: string;

  @ApiProperty({ example: '1024783456001234' })
  @Matches(/^\d{10,16}$/, { message: 'Account number must be 10–16 digits.' })
  account_number!: string;

  @ApiProperty({ example: 'PALDO' })
  @IsString()
  @Length(2, 100)
  bank_name!: string;
}

// every field optional, but null is still rejected for required ones
export class UpdateBeneficiaryDto extends PartialType(CreateBeneficiaryDto, {
  skipNullProperties: false,
}) {}

export class SearchBeneficiariesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;
}
