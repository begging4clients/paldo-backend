import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Cable TV' })
  @IsString()
  @Length(2, 50)
  name!: string;

  @ApiPropertyOptional({ example: 'tv' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto, {
  skipNullProperties: false,
}) {}

export class CreateBillerDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  category_id!: number;

  @ApiProperty({ example: 'Sample Power' })
  @IsString()
  @Length(2, 100)
  name!: string;

  @ApiProperty({ example: 'Customer Account Number' })
  @IsString()
  @Length(2, 50)
  reference_label!: string;

  @ApiProperty({ example: '^\\d{10}$' })
  @IsString()
  @Length(2, 100)
  reference_pattern!: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  min_amount!: number;

  @ApiProperty({ example: 50000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  max_amount!: number;

  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';
}

export class UpdateBillerDto extends PartialType(CreateBillerDto, {
  skipNullProperties: false,
}) {}

export class ListBillersDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  category_id?: number;
}
