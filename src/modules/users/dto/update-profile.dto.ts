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

  @ApiPropertyOptional({ example: 'juan_dc' })
  @Transform(lower)
  @ValidateIf((_, value) => value !== undefined)
  @Matches(/^[a-z0-9_.]{4,50}$/, {
    message: 'Username must be 4–50 letters, numbers, _ or .',
  })
  username?: string;

  @ApiPropertyOptional({ example: '09171234567' })
  @IsOptional()
  @Matches(/^[0-9+()\-\s]{7,20}$/, {
    message: 'Enter a valid phone number (7–20 digits, spaces, + or -).',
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