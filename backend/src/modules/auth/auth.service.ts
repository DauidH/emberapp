import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { ROLES } from '../../common/constants/roles';
import {
  AuthTokens,
  AuthUser,
  JwtPayload,
} from './types/auth-user.type';
import { GoogleProfile } from './strategies/google.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async loginWithGoogle(profile: GoogleProfile): Promise<AuthTokens> {
    const studentRole = await this.prisma.role.findUniqueOrThrow({
      where: { name: ROLES.STUDENT },
    });

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleId: profile.googleId }, { email: profile.email }],
        deletedAt: null,
      },
      include: { role: true },
    });

    if (user && !user.isActive) {
      throw new UnauthorizedException('Tu cuenta está desactivada');
    }

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          googleId: profile.googleId,
          email: profile.email,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          roleId: studentRole.id,
        },
        include: { role: true },
      });
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: profile.googleId,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          lastLoginAt: new Date(),
        },
        include: { role: true },
      });
    }

    return this.issueTokens(this.toAuthUser(user));
  }

  async loginWithPassword(email: string, password: string): Promise<AuthTokens> {
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null, isActive: true },
      include: { role: true },
    });

    if (!user?.passwordHash) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const allowedRoles = [ROLES.SUPERADMIN, ROLES.ADMIN];
    if (!allowedRoles.includes(user.role.name as typeof ROLES.SUPERADMIN)) {
      throw new UnauthorizedException(
        'El acceso por contraseña solo está disponible para administradores',
      );
    }

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.issueTokens(this.toAuthUser(user));
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const tokenHash = this.hashToken(refreshToken);

    const stored = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: { include: { role: true } },
      },
    });

    if (!stored || !stored.user.isActive || stored.user.deletedAt) {
      throw new UnauthorizedException('Refresh token inválido');
    }

    // Rotación: revocar el token usado y emitir uno nuevo.
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(this.toAuthUser(stored.user));
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  getMe(user: AuthUser): AuthUser {
    return user;
  }

  assertGoogleConfigured(): void {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
    if (!clientId || !clientSecret) {
      throw new ServiceUnavailableException(
        'Google OAuth no está configurado en el servidor',
      );
    }
  }

  buildFrontendCallbackUrl(tokens: AuthTokens): string {
    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');
    const params = new URLSearchParams({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    return `${frontendUrl}/auth/callback?${params.toString()}`;
  }

  private async issueTokens(user: AuthUser): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m') as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });

    const refreshToken = randomBytes(48).toString('hex');
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );
    const expiresAt = this.addDuration(new Date(), refreshExpiresIn);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
      },
    });

    return { accessToken, refreshToken };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private addDuration(from: Date, duration: string): Date {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new BadRequestException(`Formato de duración inválido: ${duration}`);
    }
    const value = parseInt(match[1], 10);
    const unit = match[2];
    const result = new Date(from);
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60_000,
      h: 3_600_000,
      d: 86_400_000,
    };
    result.setTime(result.getTime() + value * multipliers[unit]);
    return result;
  }

  private toAuthUser(user: {
    id: number;
    email: string;
    name: string;
    avatarUrl: string | null;
    role: { name: string };
  }): AuthUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.name as AuthUser['role'],
      avatarUrl: user.avatarUrl,
    };
  }
}
