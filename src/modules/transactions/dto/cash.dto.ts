import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

export class CashDto {
  @ApiProperty({ example: 2 })
  @IsInt()
  account_id!: number;

  @ApiProperty({ example: 1000 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(50000)
  amount!: number;
}
