import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const lower = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @ApiProperty({ example: 'Juan Dela Cruz' })
  @IsString()
  @Length(2, 100)
  full_name!: string;

  @ApiProperty({ example: 'juan@example.com' })
  @Transform(lower)
  @IsEmail({}, { message: 'Enter a valid email address.' })
  @MaxLength(150)
  email!: string;

  @ApiProperty({ example: 'juan_dc' })
  @Transform(lower)
  @Matches(/^[a-z0-9_.]{4,50}$/, {
    message: 'Username must be 4–50 letters, numbers, _ or .',
  })
  username!: string;

  @ApiProperty({ example: 'Str0ng!Pass' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  @MaxLength(72)
  @Matches(/(?=.*[A-Za-z])(?=.*\d)/, {
    message: 'Password must contain a letter and a number.',
  })
  password!: string;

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
  address?: string | null;
}
