import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class AccountCashDto {
  @ApiProperty({ example: 1000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(50000)
  amount!: number;

  @ApiPropertyOptional({ example: 'Cash-in at branch' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  description?: string;

  @ApiPropertyOptional({ example: 'bank' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  method?: string;

  @ApiPropertyOptional({ example: 'BDO ****1234' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  funding_detail?: string | null;

  @ApiProperty({ example: 'Demo@12345' })
  @IsString()
  @Length(1, 72)
  password!: string;
}
