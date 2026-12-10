import { Transform } from 'class-transformer';
import {
  IsDate,
  IsEmail,
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;
  @IsString()
  @MinLength(8)
  password: string;
  @IsString()
  name: string;
  @IsString()
  surname: string;
  @IsString()
  dateOfBirth: string;
  @IsString()
  phoneNo: string;
}

export class OAuthLoginDto {
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;
  @IsOptional()
  @IsString()
  fullName?: string;
  @IsEnum(['FACEBOOK', 'GOOGLE'])
  provider: string;
  @IsString()
  token: string;
}

export class LoginDto {
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;
  @IsString()
  @MinLength(8)
  password: string;
}

export class UserDto {
  @IsUUID()
  id: string;
  @IsEmail()
  email: string;
  @IsString()
  name: string;
  @IsString()
  surname: string;
  @IsDate()
  createdAt: Date;
  @IsDate()
  updatedAt: Date;
}

export class AuthResponseDto {
  @IsString()
  accessToken: string;
  @IsNumber()
  expiresIn: number;
  @IsObject()
  user: UserDto;
}

export class ForgotPasswordDto {
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  token: string;
  @IsString()
  @MinLength(8)
  newPassword: string;
}

export class ResetPasswordTokenDto {
  @IsString()
  token: string;
  @IsString()
  email: string;
  @IsDate()
  expiresAt: Date;
}

export class VerifyEmailDto {
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;

  @IsString()
  @MinLength(6)
  code: string;
}

export class ResendVerificationDto {
  @IsEmail()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;
}
