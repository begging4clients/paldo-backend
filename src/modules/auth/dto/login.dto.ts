import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'alex', description: 'Email or username' })
  @IsString()
  @Length(3, 150)
  identity!: string;

  @ApiProperty({ example: 'Demo@12345' })
  @IsString()
  @Length(1, 72)
  password!: string;
}
