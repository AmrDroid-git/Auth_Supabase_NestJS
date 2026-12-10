import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import {
  RegisterDto,
  LoginDto,
  OAuthLoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ResendResetCodeDto,
  VerifyEmailDto,
  ResendVerificationDto,
  UpdateVerificationSettingDto,
} from '@auth/auth.dto';
import { SkipThrottle, Throttle, seconds } from '@nestjs/throttler';

import { AuthService } from '@auth/auth.service';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @SkipThrottle()
  @Get('verification-setting')
  @HttpCode(HttpStatus.OK)
  getVerificationSetting() {
    return this.authService.getAuthSettings();
  }

  @SkipThrottle()
  @Patch('verification-setting')
  @HttpCode(HttpStatus.OK)
  updateVerificationSetting(@Body() dto: UpdateVerificationSettingDto) {
    return this.authService.updateAuthSettings(dto);
  }

  // Max 3 registration emails per minute per IP
  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Throttle({ default: { limit: 5, ttl: seconds(60) } })
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() verifyEmailDto: VerifyEmailDto) {
    return this.authService.verifyEmail(verifyEmailDto);
  }

  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  resendVerification(@Body() resendDto: ResendVerificationDto) {
    return this.authService.resendVerification(resendDto);
  }

  @Throttle({ default: { limit: 5, ttl: seconds(60) } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('oauth-login')
  @HttpCode(HttpStatus.OK)
  async oauthLogin(@Body() oauthLoginDto: OAuthLoginDto) {
    return this.authService.oauthLogin(oauthLoginDto);
  }

  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Throttle({ default: { limit: 3, ttl: seconds(60) } })
  @Post('resend-reset-code')
  @HttpCode(HttpStatus.OK)
  async resendResetCode(@Body() resendResetCodeDto: ResendResetCodeDto) {
    return this.authService.resendResetCode(resendResetCodeDto);
  }

  @Throttle({ default: { limit: 5, ttl: seconds(60) } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }
}
