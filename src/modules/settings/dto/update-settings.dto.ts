import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsObject,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

// may be left out, but may not be null
const Optional = () => ValidateIf((_, value) => value !== undefined);

export class NotificationsPatch {
  @ApiPropertyOptional() @Optional() @IsBoolean() email_enabled?: boolean;
  @ApiPropertyOptional() @Optional() @IsBoolean() sms_enabled?: boolean;
  @ApiPropertyOptional() @Optional() @IsBoolean() push_enabled?: boolean;
  @ApiPropertyOptional() @Optional() @IsBoolean() transaction_alerts?: boolean;
  @ApiPropertyOptional() @Optional() @IsBoolean() bill_reminders?: boolean;
  @ApiPropertyOptional() @Optional() @IsBoolean() promotions?: boolean;
}

export class SecurityPatch {
  @ApiPropertyOptional() @Optional() @IsBoolean() two_factor_enabled?: boolean;
  @ApiPropertyOptional() @Optional() @IsBoolean() biometric_login?: boolean;
  @ApiPropertyOptional() @Optional() @IsBoolean() login_alerts?: boolean;
}

export class DisplayPatch {
  @ApiPropertyOptional()
  @Optional()
  @IsIn(['light', 'dark', 'system'])
  theme?: 'light' | 'dark' | 'system';

  @ApiPropertyOptional() @Optional() @IsBoolean() balance_hidden?: boolean;

  @ApiPropertyOptional()
  @Optional()
  @IsIn(['en', 'fil'])
  language?: 'en' | 'fil';
}

export class UpdateSettingsDto {
  @ApiPropertyOptional({ type: NotificationsPatch })
  @Optional()
  @IsObject()
  @ValidateNested()
  @Type(() => NotificationsPatch)
  notifications?: NotificationsPatch;

  @ApiPropertyOptional({ type: SecurityPatch })
  @Optional()
  @IsObject()
  @ValidateNested()
  @Type(() => SecurityPatch)
  security?: SecurityPatch;

  @ApiPropertyOptional({ type: DisplayPatch })
  @Optional()
  @IsObject()
  @ValidateNested()
  @Type(() => DisplayPatch)
  display?: DisplayPatch;
}
