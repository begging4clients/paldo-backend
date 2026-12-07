import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsFutureDate } from '../../../common/utils/is-future-date';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateGoalDto {
  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsInt()
  account_id!: number;

  @ApiProperty({ example: 'New Laptop' })
  @Transform(trim)
  @IsString()
  @Length(1, 60, { message: 'Goal name must be 1–60 characters.' })
  name!: string;

  @ApiProperty({ example: 1000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(999999999)
  target_amount!: number;

  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsOptional()
  @IsDateString()
  @IsFutureDate()
  target_date?: string;

  @ApiPropertyOptional({ example: 'blue' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  icon_color?: string;
}

// account_id is accepted (the frontend sends it) but can't change the account
export class UpdateGoalDto extends PartialType(CreateGoalDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({ enum: ['cancelled'] })
  @IsOptional()
  @IsIn(['cancelled'])
  status?: 'cancelled';
}

export class ContributeDto {
  @ApiProperty({ example: 400 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  amount!: number;

  // sent by the frontend; must be the goal's own account
  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  account_id?: number;
}
