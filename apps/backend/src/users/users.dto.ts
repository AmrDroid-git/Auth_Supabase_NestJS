import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AddressType, Gender, ProfileVisibility } from '../../generated/prisma';

export class UpdateAddressDto {
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Address label cannot exceed 50 characters' })
  label?: string;

  @IsOptional()
  @IsEnum(AddressType)
  type?: AddressType;

  @IsString()
  @MinLength(2, { message: 'Recipient name must be at least 2 characters' })
  @MaxLength(100, { message: 'Recipient name cannot exceed 100 characters' })
  recipientName!: string;

  @IsString()
  @MinLength(5, { message: 'Phone number must be at least 5 characters' })
  @MaxLength(30, { message: 'Phone number cannot exceed 30 characters' })
  phoneNo!: string;

  @IsString()
  @MinLength(3, { message: 'Street address must be at least 3 characters' })
  @MaxLength(150, { message: 'Street address cannot exceed 150 characters' })
  streetLine1!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150, { message: 'Street line 2 cannot exceed 150 characters' })
  streetLine2?: string;

  @IsString()
  @MinLength(2, { message: 'City must be at least 2 characters' })
  @MaxLength(80, { message: 'City cannot exceed 80 characters' })
  city!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80, { message: 'State/Province cannot exceed 80 characters' })
  state?: string;

  @IsString()
  @MinLength(2, { message: 'Postal code must be at least 2 characters' })
  @MaxLength(20, { message: 'Postal code cannot exceed 20 characters' })
  postalCode!: string;

  @IsString()
  @MinLength(2, {
    message: 'Country code must be 2–3 characters (e.g., TN, US)',
  })
  @MaxLength(3, { message: 'Country code cannot exceed 3 characters' })
  countryCode!: string;
}

export class UpdateProfileDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === ''
      ? null
      : value?.trim().toLowerCase(),
  )
  @IsString()
  @MinLength(3, { message: 'Nickname must be at least 3 characters' })
  @MaxLength(30, { message: 'Nickname cannot exceed 30 characters' })
  @Matches(/^[a-z0-9_.-]+$/, {
    message:
      'Nickname can only contain lowercase letters, numbers, dots, underscores, and hyphens',
  })
  username?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? null : value?.trim(),
  )
  @IsString()
  @MaxLength(300, { message: 'Bio cannot exceed 300 characters' })
  bio?: string | null;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender | null;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  locale?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  currency?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? null : value?.trim(),
  )
  @IsString()
  @MaxLength(60, { message: 'Timezone cannot exceed 60 characters' })
  timezone?: string | null;

  @IsOptional()
  @IsEnum(ProfileVisibility)
  profileVisibility?: ProfileVisibility;

  @IsOptional()
  @IsBoolean()
  showOnlineStatus?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateAddressDto)
  defaultAddress?: UpdateAddressDto;
}

export class UpdateNameDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'First name must be at least 2 characters' })
  @MaxLength(60, { message: 'First name cannot exceed 60 characters' })
  name!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Last name is required' })
  @MaxLength(60, { message: 'Last name cannot exceed 60 characters' })
  surname!: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() === '' ? null : value?.trim(),
  )
  @IsString()
  @MaxLength(150, { message: 'Reason cannot exceed 150 characters' })
  reason?: string | null;
}
