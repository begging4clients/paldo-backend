import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsNumber, IsPositive, IsString, Length } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateBillPaymentDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  account_id!: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  biller_id!: number;

  @ApiProperty({ example: '1234567890' })
  @Transform(trim)
  @IsString()
  @Length(1, 50)
  account_reference!: string;

  @ApiProperty({ example: 500 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;
}
