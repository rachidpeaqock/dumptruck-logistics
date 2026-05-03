import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole, AuthProvider } from '@prisma/client';
import { OAuthProfile } from './strategies/google.strategy';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        name: dto.name,
        passwordHash,
        role: dto.role || UserRole.CUSTOMER,
      },
    });

    if (user.role === UserRole.DRIVER) {
      await this.prisma.driverProfile.create({ data: { userId: user.id } });
    }

    return this.signToken(user.id, user.email, user.role);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    if (!user.passwordHash) {
      throw new UnauthorizedException(
        `This account uses ${user.authProvider.toLowerCase()} sign-in. Please use the social login button.`,
      );
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

    return this.signToken(user.id, user.email, user.role);
  }

  /**
   * Resolve an OAuth profile to an existing or newly-created user, then
   * return a signed JWT. Defaults the role to CUSTOMER for new accounts —
   * the user can still register as a driver via the standard flow.
   */
  async validateOAuthLogin(profile: OAuthProfile, role: UserRole = UserRole.CUSTOMER) {
    const provider = profile.provider as AuthProvider;

    // 1. Same provider+providerId already linked → just sign in
    let user = await this.prisma.user.findUnique({
      where: { authProvider_providerId: { authProvider: provider, providerId: profile.providerId } },
    });

    // 2. Email exists locally — link the OAuth identity to that account
    if (!user) {
      user = await this.prisma.user.findUnique({ where: { email: profile.email } });
      if (user) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            authProvider: provider,
            providerId: profile.providerId,
            avatarUrl: user.avatarUrl || profile.avatarUrl,
          },
        });
      }
    }

    // 3. Net-new user — create record (no password)
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: profile.email,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          authProvider: provider,
          providerId: profile.providerId,
          role,
        },
      });

      if (user.role === UserRole.DRIVER) {
        await this.prisma.driverProfile.create({ data: { userId: user.id } });
      }
    }

    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

    return this.signToken(user.id, user.email, user.role);
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        avatarUrl: true,
        role: true,
        plan: true,
        authProvider: true,
        createdAt: true,
        driverProfile: true,
      },
    });
  }

  private signToken(userId: string, email: string, role: UserRole) {
    const token = this.jwt.sign({ sub: userId, email, role });
    return { accessToken: token, role };
  }
}
