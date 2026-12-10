import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { JwtService } from '@nestjs/jwt';
import { MailerService } from '@nestjs-modules/mailer';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomInt } from 'crypto';

import { Provider } from '../../generated/prisma';
import { PrismaService } from '@prisma/prisma.service';
import { parseDate } from '@lib/helperFunctions/parseDate';
import {
  RegisterDto,
  LoginDto,
  AuthResponseDto,
  OAuthLoginDto,
  UserDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyEmailDto,
  ResendVerificationDto,
} from '@auth/auth.dto';

const CODE_EXPIRY_MS = 4 * 60 * 1000; // 4 minutes
const MAX_RESENDS = 3;
const MAX_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mailerService: MailerService,
    @InjectPinoLogger(AuthService.name) private readonly logger: PinoLogger,
  ) {}

  private getSupabaseClient(): SupabaseClient {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      this.logger.error(
        'Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment',
      );
      throw new InternalServerErrorException(
        'OAuth provider is not configured',
      );
    }

    return createClient(supabaseUrl, supabaseKey);
  }

  private splitFullName(fullName: string): { name: string; surname: string } {
    const [name = '', ...rest] = (fullName || '').trim().split(/\s+/);
    return {
      name,
      surname: rest.join(' '),
    };
  }

  private hashVerificationCode(email: string, code: string): string {
    return createHash('sha256')
      .update(`${email.trim().toLowerCase()}:${code.trim()}`)
      .digest('hex');
  }

  private generateSixDigitCode(): string {
    return randomInt(100000, 1000000).toString();
  }

  async register(dto: RegisterDto) {
    this.logger.info({ email: dto.email }, 'Register verification request');

    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.email }, { phoneNo: dto.phoneNo }],
      },
    });
    if (existingUser) {
      if (existingUser.email === dto.email) {
        throw new ConflictException('Email already registered');
      }
      if (existingUser.phoneNo === dto.phoneNo) {
        throw new ConflictException('Phone number already registered');
      }
    }

    const existingOAuthUser = await this.prisma.oAuthUser.findUnique({
      where: { email: dto.email },
    });
    if (existingOAuthUser) {
      throw new ConflictException(
        `This email is already registered with ${existingOAuthUser.provider}. Please sign in with OAuth.`,
      );
    }

    const activePendingPhone = await this.prisma.pendingVerification.findFirst({
      where: {
        phoneNo: dto.phoneNo,
        email: { not: dto.email },
        expiresAt: { gt: new Date() },
      },
    });
    if (activePendingPhone) {
      throw new ConflictException(
        'Phone number is currently pending verification by another signup',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const code = this.generateSixDigitCode();
    const codeHash = this.hashVerificationCode(dto.email, code);
    const expiresAt = new Date(Date.now() + CODE_EXPIRY_MS);
    const parsedDob = parseDate(dto.dateOfBirth);

    await this.prisma.pendingVerification.upsert({
      where: { email: dto.email },
      create: {
        email: dto.email,
        password: hashedPassword,
        name: dto.name,
        surname: dto.surname,
        dateOfBirth: parsedDob,
        phoneNo: dto.phoneNo,
        codeHash,
        expiresAt,
        resendCount: 0,
        attempts: 0,
      },
      update: {
        password: hashedPassword,
        name: dto.name,
        surname: dto.surname,
        dateOfBirth: parsedDob,
        phoneNo: dto.phoneNo,
        codeHash,
        expiresAt,
        resendCount: 0,
        attempts: 0,
      },
    });

    await this.sendVerificationCodeEmail(dto.email, dto.name, code);

    return {
      message: 'Verification code sent to your email',
      email: dto.email,
      expiresAt: expiresAt.toISOString(),
      resendsRemaining: MAX_RESENDS,
    };
  }

  async verifyEmail(dto: VerifyEmailDto): Promise<AuthResponseDto> {
    this.logger.info({ email: dto.email }, 'Email verification attempt');

    const pending = await this.prisma.pendingVerification.findUnique({
      where: { email: dto.email },
    });

    if (!pending) {
      throw new BadRequestException(
        'No pending verification found. Please register again.',
      );
    }

    if (pending.expiresAt < new Date()) {
      throw new BadRequestException(
        'Verification code has expired. Please request a new code.',
      );
    }

    if (pending.attempts >= MAX_ATTEMPTS) {
      throw new BadRequestException(
        'Too many invalid attempts. Please request a new verification code.',
      );
    }

    const incomingHash = this.hashVerificationCode(dto.email, dto.code);
    if (incomingHash !== pending.codeHash) {
      await this.prisma.pendingVerification.update({
        where: { id: pending.id },
        data: { attempts: { increment: 1 } },
      });
      const remaining = MAX_ATTEMPTS - (pending.attempts + 1);
      throw new BadRequestException(
        remaining > 0
          ? `Invalid verification code. ${remaining} attempt(s) remaining.`
          : 'Too many invalid attempts. Please request a new verification code.',
      );
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findFirst({
        where: {
          OR: [{ email: pending.email }, { phoneNo: pending.phoneNo }],
        },
      });
      if (existing) {
        await tx.pendingVerification.delete({ where: { id: pending.id } });
        throw new ConflictException(
          existing.email === pending.email
            ? 'Email already registered'
            : 'Phone number already registered',
        );
      }

      const createdUser = await tx.user.create({
        data: {
          email: pending.email,
          password: pending.password,
          name: pending.name,
          surname: pending.surname,
          dateOfBirth: pending.dateOfBirth,
          phoneNo: pending.phoneNo,
          provider: Provider.EMAIL,
        },
      });

      await tx.pendingVerification.delete({ where: { id: pending.id } });
      return createdUser;
    });

    this.logger.info({ email: user.email }, 'Email verified and user created');
    return this.generateAuthResponse(user);
  }

  async resendVerification(dto: ResendVerificationDto) {
    this.logger.info({ email: dto.email }, 'Resend verification code attempt');

    const pending = await this.prisma.pendingVerification.findUnique({
      where: { email: dto.email },
    });

    if (!pending) {
      throw new BadRequestException(
        'No pending registration found. Please register again.',
      );
    }

    if (pending.resendCount >= MAX_RESENDS) {
      throw new BadRequestException(
        'Maximum resend limit (3) reached. Please register again.',
      );
    }

    const elapsedMs = Date.now() - pending.updatedAt.getTime();
    if (elapsedMs < 10_000) {
      throw new BadRequestException(
        'Please wait a few seconds before requesting another code.',
      );
    }

    const code = this.generateSixDigitCode();
    const codeHash = this.hashVerificationCode(pending.email, code);
    const expiresAt = new Date(Date.now() + CODE_EXPIRY_MS);

    const updated = await this.prisma.pendingVerification.update({
      where: { id: pending.id },
      data: {
        codeHash,
        expiresAt,
        resendCount: { increment: 1 },
        attempts: 0,
      },
    });

    await this.sendVerificationCodeEmail(pending.email, pending.name, code);

    return {
      message: 'A new verification code has been sent to your email',
      email: pending.email,
      expiresAt: expiresAt.toISOString(),
      resendsRemaining: MAX_RESENDS - updated.resendCount,
    };
  }

  private async sendVerificationCodeEmail(
    email: string,
    name: string,
    code: string,
  ) {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Verify Your Email</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #1e293b;
            max-width: 560px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #1e293b;
            color: #ffffff;
            padding: 20px;
            text-align: center;
            border-radius: 8px 8px 0 0;
          }
          .content {
            background-color: #f8fafc;
            padding: 24px;
            border: 1px solid #e2e8f0;
            border-radius: 0 0 8px 8px;
          }
          .code-box {
            background-color: #ffffff;
            border: 2px dashed #228be6;
            border-radius: 8px;
            padding: 16px;
            text-align: center;
            font-size: 32px;
            font-weight: 700;
            letter-spacing: 8px;
            color: #228be6;
            margin: 20px 0;
          }
          .footer {
            margin-top: 16px;
            font-size: 12px;
            color: #64748b;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2 style="margin: 0;">Verify Your Email Address</h2>
        </div>
        <div class="content">
          <p>Hello ${name || 'there'},</p>
          <p>Use the verification code below to complete your registration:</p>
          <div class="code-box">${code}</div>
          <p><strong>This code will expire in 4 minutes.</strong></p>
          <p>If you did not create an account, you can safely ignore this email. Never share this code with anyone.</p>
        </div>
        <div class="footer">
          <p>This is an automated message. Please do not reply.</p>
        </div>
      </body>
      </html>
    `;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Your Email Verification Code',
      html: htmlContent,
    });

    this.logger.info({ email }, 'Verification code email sent');
  }

  async login(dto: LoginDto) {
    this.logger.info({ email: dto.email }, 'Login attempt');

    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) {
      throw new UnauthorizedException('Invalid credentials');
    }

    this.logger.info({ email: dto.email }, 'Login successful');
    return this.generateAuthResponse(user);
  }

  async oauthLogin(dto: OAuthLoginDto) {
    this.logger.info({ provider: dto.provider }, 'OAuth login attempt');

    const supabase = this.getSupabaseClient();
    const { data, error } = await supabase.auth.getUser(dto.token);

    if (error || !data.user?.email) {
      throw new UnauthorizedException('Invalid or expired OAuth token');
    }

    const verifiedEmail = data.user.email.trim().toLowerCase();

    const existingPasswordUser = await this.prisma.user.findUnique({
      where: { email: verifiedEmail },
    });
    if (existingPasswordUser) {
      throw new ConflictException(
        'This email is already registered with a password. Please sign in with email and password.',
      );
    }

    const existingOAuthUser = await this.prisma.oAuthUser.findUnique({
      where: { email: verifiedEmail },
    });

    if (existingOAuthUser) {
      const { name, surname } = this.splitFullName(existingOAuthUser.fullName);
      return this.generateAuthResponse({
        id: existingOAuthUser.id,
        email: existingOAuthUser.email,
        name,
        surname,
        createdAt: existingOAuthUser.createdAt,
        updatedAt: existingOAuthUser.updatedAt,
      });
    }

    const resolvedFullName =
      dto.fullName?.trim() ||
      data.user.user_metadata?.full_name ||
      data.user.user_metadata?.name ||
      verifiedEmail.split('@')[0];

    const newUser = await this.prisma.oAuthUser.create({
      data: {
        email: verifiedEmail,
        fullName: resolvedFullName,
        provider: dto.provider as Provider,
      },
    });

    const { name, surname } = this.splitFullName(newUser.fullName);

    return this.generateAuthResponse({
      id: newUser.id,
      email: newUser.email,
      name,
      surname,
      createdAt: newUser.createdAt,
      updatedAt: newUser.updatedAt,
    });
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    this.logger.info({ email: dto.email }, 'Forgot password attempt');

    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    await this.sendResetPasswordLink(user.id, dto.email);

    return { message: 'Password reset link sent to your email' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    this.logger.info('Password reset attempt');

    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { token: dto.token },
    });

    if (!resetToken) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    if (resetToken.used) {
      throw new BadRequestException('Reset token has already been used');
    }

    if (resetToken.expiresAt < new Date()) {
      throw new BadRequestException('Reset token has expired');
    }

    const user = await this.prisma.user.findUnique({
      where: { email: resetToken.email },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { used: true },
      }),
    ]);

    return { message: 'Password reset successful' };
  }

  private async sendResetPasswordLink(userId: string, email: string) {
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000);

    await this.prisma.passwordResetToken.create({
      data: {
        email,
        token,
        expiresAt,
      },
    });

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:4200'}/reset-password?token=${token}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
          <meta charset="utf-8">
          <title>Password Reset</title>
          <style>
              body {
                  font-family: Arial, sans-serif;
                  line-height: 1.6;
                  color: #333;
                  max-width: 600px;
                  margin: 0 auto;
                  padding: 20px;
              }
              .header {
                  background-color: #4CAF50;
                  color: white;
                  padding: 20px;
                  text-align: center;
                  border-radius: 5px 5px 0 0;
              }
              .content {
                  background-color: #f9f9f9;
                  padding: 20px;
                  border-radius: 0 0 5px 5px;
              }
              .button {
                  display: inline-block;
                  background-color: #4CAF50;
                  color: white;
                  padding: 12px 24px;
                  text-decoration: none;
                  border-radius: 4px;
                  margin: 20px 0;
              }
              .footer {
                  margin-top: 20px;
                  font-size: 12px;
                  color: #666;
                  text-align: center;
              }
          </style>
      </head>
      <body>
          <div class="header">
              <h1>Password Reset Request</h1>
          </div>
          <div class="content">
              <p>Hello,</p>
              <p>You have requested to reset your password. Click the button below to reset your password:</p>
              <a href="${resetUrl}" class="button">Reset Password</a>
              <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
              <p>${resetUrl}</p>
              <p><strong>This link will expire in 1 hour for security reasons.</strong></p>
              <p>If you didn't request this password reset, please ignore this email. Your password will remain unchanged.</p>
              <p>Best regards,<br>Your Application Team</p>
          </div>
          <div class="footer">
              <p>This is an automated email. Please do not reply to this message.</p>
          </div>
      </body>
      </html>
    `;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Password Reset Request',
      html: htmlContent,
    });
  }

  private generateToken(userId: string, email: string) {
    const payload = { sub: userId, email };
    return {
      accessToken: this.jwtService.sign(payload),
      expiresIn: 3600,
    };
  }

  private generateAuthResponse(user: UserDto): AuthResponseDto {
    const safeUser: UserDto = {
      id: user.id,
      email: user.email,
      name: user.name,
      surname: user.surname,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
    const token = this.generateToken(safeUser.id, safeUser.email);
    return {
      ...token,
      user: safeUser,
    };
  }
}
