import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import { join } from 'path';
import { MediaType } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateNameDto, UpdateProfileDto } from './users.dto';

export interface UploadedImageFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const STORAGE_BUCKET = 'profile-media';
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        surname: true,
        dateOfBirth: true,
        phoneNo: true,
        provider: true,
        username: true,
        bio: true,
        gender: true,
        avatarUrl: true,
        coverUrl: true,
        status: true,
        isVerified: true,
        locale: true,
        currency: true,
        timezone: true,
        createdAt: true,
        deletedAt: true,
        roles: {
          select: {
            assignedAt: true,
            role: {
              select: {
                name: true,
                description: true,
              },
            },
          },
        },
        preferences: {
          select: {
            profileVisibility: true,
            showOnlineStatus: true,
            emailNotifications: true,
            pushNotifications: true,
            marketingEmails: true,
            theme: true,
          },
        },
        addresses: {
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
        },
        nameHistory: {
          orderBy: { changedAt: 'desc' },
          select: {
            id: true,
            oldName: true,
            oldSurname: true,
            reason: true,
            changedAt: true,
          },
        },
      },
    });

    if (!user || user.deletedAt) {
      throw new NotFoundException('User profile not found');
    }

    return {
      ...user,
      roles: user.roles.map((r) => r.role.name),
    };
  }

  async updateMyProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.username) {
      const existingUsername = await this.prisma.user.findFirst({
        where: {
          username: dto.username,
          id: { not: userId },
        },
        select: { id: true },
      });

      if (existingUsername) {
        throw new ConflictException('This nickname is already taken');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(dto.username !== undefined && { username: dto.username }),
          ...(dto.bio !== undefined && { bio: dto.bio }),
          ...(dto.gender !== undefined && { gender: dto.gender }),
          ...(dto.locale !== undefined && { locale: dto.locale }),
          ...(dto.currency !== undefined && { currency: dto.currency }),
          ...(dto.timezone !== undefined && { timezone: dto.timezone }),
        },
      });

      if (
        dto.profileVisibility !== undefined ||
        dto.showOnlineStatus !== undefined
      ) {
        await tx.userPreference.upsert({
          where: { userId },
          create: {
            userId,
            profileVisibility: dto.profileVisibility ?? 'PUBLIC',
            showOnlineStatus: dto.showOnlineStatus ?? true,
          },
          update: {
            ...(dto.profileVisibility !== undefined && {
              profileVisibility: dto.profileVisibility,
            }),
            ...(dto.showOnlineStatus !== undefined && {
              showOnlineStatus: dto.showOnlineStatus,
            }),
          },
        });
      }

      if (dto.defaultAddress) {
        const existingAddress =
          (await tx.userAddress.findFirst({
            where: { userId, isDefault: true },
          })) ??
          (await tx.userAddress.findFirst({
            where: { userId },
          }));

        if (existingAddress) {
          await tx.userAddress.update({
            where: { id: existingAddress.id },
            data: {
              ...dto.defaultAddress,
              isDefault: true,
            },
          });
        } else {
          await tx.userAddress.create({
            data: {
              userId,
              ...dto.defaultAddress,
              isDefault: true,
            },
          });
        }
      }
    });

    return this.getMyProfile(userId);
  }

  async updateMyName(userId: string, dto: UpdateNameDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        surname: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt) {
      throw new NotFoundException('User profile not found');
    }

    if (user.name === dto.name && user.surname === dto.surname) {
      throw new BadRequestException(
        'Please enter a different first or last name',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userNameHistory.create({
        data: {
          userId,
          oldName: user.name,
          oldSurname: user.surname,
          reason: dto.reason ?? null,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          name: dto.name,
          surname: dto.surname,
        },
      });
    });

    return this.getMyProfile(userId);
  }

  async uploadProfilePhoto(
    userId: string,
    kind: 'AVATAR' | 'COVER',
    file?: UploadedImageFile,
  ) {
    if (!file) {
      throw new BadRequestException('Please select an image file to upload');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Only JPEG, PNG, WebP, or GIF images are allowed',
      );
    }

    const ext = this.detectVerifiedExtension(file.buffer);
    if (!ext) {
      throw new BadRequestException('Invalid or corrupted image file');
    }

    const folder = kind === 'AVATAR' ? 'avatars' : 'covers';
    const filename = `${randomUUID()}.${ext}`;
    const { url, storageKey } = await this.storeImageFile(
      folder,
      userId,
      filename,
      file,
    );

    const previousMedia = await this.prisma.userMedia.findMany({
      where: {
        userId,
        type: kind as MediaType,
        isCurrent: true,
      },
      select: { id: true, storageKey: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.userMedia.updateMany({
        where: { userId, type: kind as MediaType, isCurrent: true },
        data: { isCurrent: false },
      });

      await tx.userMedia.create({
        data: {
          userId,
          type: kind as MediaType,
          url,
          storageKey,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          isCurrent: true,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: kind === 'AVATAR' ? { avatarUrl: url } : { coverUrl: url },
      });
    });

    // Clean up replaced storage object in background
    for (const old of previousMedia) {
      await this.removeStoredFile(old.storageKey);
    }

    return this.getMyProfile(userId);
  }

  async deleteProfilePhoto(userId: string, kind: 'AVATAR' | 'COVER') {
    const currentMedia = await this.prisma.userMedia.findMany({
      where: {
        userId,
        type: kind as MediaType,
        isCurrent: true,
      },
      select: { id: true, storageKey: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.userMedia.updateMany({
        where: { userId, type: kind as MediaType, isCurrent: true },
        data: { isCurrent: false },
      });

      await tx.user.update({
        where: { id: userId },
        data: kind === 'AVATAR' ? { avatarUrl: null } : { coverUrl: null },
      });
    });

    for (const item of currentMedia) {
      await this.removeStoredFile(item.storageKey);
    }

    return this.getMyProfile(userId);
  }

  private detectVerifiedExtension(buffer: Buffer): string | null {
    if (!buffer || buffer.length < 12) return null;

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'jpg';
    }
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return 'png';
    }
    // GIF: GIF87a or GIF89a
    if (
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38
    ) {
      return 'gif';
    }
    // WebP: RIFF....WEBP
    if (
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return 'webp';
    }

    return null;
  }

  private async storeImageFile(
    folder: 'avatars' | 'covers',
    userId: string,
    filename: string,
    file: UploadedImageFile,
  ): Promise<{ url: string; storageKey: string }> {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceRoleKey) {
      const supabase = createClient(supabaseUrl, serviceRoleKey);
      const objectPath = `${folder}/${userId}/${filename}`;

      // Ensure bucket exists on first upload
      await supabase.storage
        .createBucket(STORAGE_BUCKET, { public: true })
        .catch(() => {});

      const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(objectPath, file.buffer, {
          contentType: file.mimetype,
          upsert: true,
        });

      if (error) {
        throw new InternalServerErrorException(
          `Storage upload failed: ${error.message}`,
        );
      }

      const { data } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(objectPath);
      return {
        url: data.publicUrl,
        storageKey: objectPath,
      };
    }

    // Local disk fallback when SUPABASE_SERVICE_ROLE_KEY is not set
    const relativeDir = join('uploads', 'media', folder, userId);
    const fullDir = join(process.cwd(), relativeDir);
    await fs.mkdir(fullDir, { recursive: true });
    await fs.writeFile(join(fullDir, filename), file.buffer);

    const baseUrl =
      process.env.BACKEND_URL || `http://localhost:${process.env.PORT ?? 4000}`;

    return {
      url: `${baseUrl}/uploads/media/${folder}/${userId}/${filename}`,
      storageKey: `local:${folder}/${userId}/${filename}`,
    };
  }

  private async removeStoredFile(storageKey?: string | null): Promise<void> {
    if (!storageKey) return;

    if (storageKey.startsWith('local:')) {
      const rel = storageKey.replace(/^local:/, '');
      const fullPath = join(process.cwd(), 'uploads', 'media', rel);
      await fs.unlink(fullPath).catch(() => {});
      return;
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supabaseUrl && serviceRoleKey) {
      const supabase = createClient(supabaseUrl, serviceRoleKey);
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([storageKey])
        .catch(() => {});
    }
  }
}
