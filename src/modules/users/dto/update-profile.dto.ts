import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { lower } from '../../../common/utils/transforms';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(2, 100)
  full_name?: string;

  @ApiPropertyOptional()
  @Transform(lower)
  @ValidateIf((_, value) => value !== undefined)
  @IsEmail({}, { message: 'Enter a valid email address.' })
  @MaxLength(150)
  email?: string;

  @ApiPropertyOptional({ example: '09171234567' })
  @IsOptional()
  @Matches(/^09\d{9}$/, {
    message: 'Use an 11-digit PH mobile number (09xxxxxxxxx).',
  })
  phone?: string;

  @ApiPropertyOptional({ example: '2000-01-31' })
  @IsOptional()
  @IsDateString({}, { message: 'Use the format YYYY-MM-DD.' })
  date_of_birth?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl()
  @MaxLength(255)
  avatar_url?: string;
}
