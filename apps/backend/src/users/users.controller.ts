import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '@auth/jwt-auth.guard';
import { UploadedImageFile, UsersService } from '@users/users.service';
import { UpdateNameDto, UpdateProfileDto } from './users.dto';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @UseGuards(JwtAuthGuard)
  @Get('test')
  getAll() {
    return 'protected route test';
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMyProfile(@Req() req: any) {
    return this.usersService.getMyProfile(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me')
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  updateMyProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateMyProfile(req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me/name')
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  updateMyName(@Req() req: any, @Body() dto: UpdateNameDto) {
    return this.usersService.updateMyName(req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('me/avatar')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES } }),
  )
  uploadAvatar(@Req() req: any, @UploadedFile() file: UploadedImageFile) {
    return this.usersService.uploadProfilePhoto(
      req.user.userId,
      'AVATAR',
      file,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Delete('me/avatar')
  deleteAvatar(@Req() req: any) {
    return this.usersService.deleteProfilePhoto(req.user.userId, 'AVATAR');
  }

  @UseGuards(JwtAuthGuard)
  @Post('me/cover')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES } }),
  )
  uploadCover(@Req() req: any, @UploadedFile() file: UploadedImageFile) {
    return this.usersService.uploadProfilePhoto(req.user.userId, 'COVER', file);
  }

  @UseGuards(JwtAuthGuard)
  @Delete('me/cover')
  deleteCover(@Req() req: any) {
    return this.usersService.deleteProfilePhoto(req.user.userId, 'COVER');
  }
}
