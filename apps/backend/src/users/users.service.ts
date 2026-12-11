import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './users.dto';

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
}
