import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { UsersService } from '../users/users.service';
import { PasswordService } from '../common/password.service';
import { JwtService } from '../common/jwt.service';
import { RefreshSession } from './model/refresh-session.model';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
    @InjectModel(RefreshSession)
    private readonly refreshSessionModel: typeof RefreshSession,
  ) {}

  async register(dto: {
    email: string;
    password: string;
    displayName: string;
  }) {
    const email = dto.email?.trim().toLowerCase();
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new BadRequestException('A valid email address is required');
    }

    if (!dto.password || dto.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const displayName = dto.displayName?.trim();
    if (!displayName || displayName.length < 1 || displayName.length > 40) {
      throw new BadRequestException('Display name must be between 1 and 40 characters');
    }

    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      throw new ConflictException('That email already has an account');
    }

    const passwordHash = this.passwordService.hashPassword(dto.password);
    const user = await this.usersService.create({
      email,
      passwordHash,
      displayName,
    });

    const tokens = await this.createSession(user.id, user.email, user.displayName);

    return {
      statusCode: 201,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async login(dto: { email: string; password: string }) {
    const email = dto.email?.trim().toLowerCase();
    if (!email || !dto.password) {
      throw new UnauthorizedException('Email or password is incorrect');
    }

    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Email or password is incorrect');
    }

    const valid = this.passwordService.verifyPassword(
      dto.password,
      user.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedException('Email or password is incorrect');
    }

    const tokens = await this.createSession(user.id, user.email, user.displayName);

    return {
      statusCode: 200,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const tokenHash = this.jwtService.hashToken(refreshToken);
    const session = await this.refreshSessionModel.findOne({
      where: { tokenHash },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh session');
    }

    // Reuse detection
    if (session.isRevoked) {
      await this.refreshSessionModel.update(
        { isRevoked: true },
        { where: { familyId: session.familyId } },
      );
      throw new UnauthorizedException('Revoked token reuse detected');
    }

    if (new Date() > new Date(session.expiresAt)) {
      throw new UnauthorizedException('Refresh session expired');
    }

    const user = await this.usersService.findById(session.userId);
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    session.isRevoked = true;
    await session.save();

    const newTokens = await this.createSession(
      user.id,
      user.email,
      user.displayName,
      session.familyId,
    );

    session.replacedById = newTokens.sessionId;
    await session.save();

    return {
      statusCode: 200,
      accessToken: newTokens.accessToken,
      refreshToken: newTokens.refreshToken,
    };
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      const tokenHash = this.jwtService.hashToken(refreshToken);
      await this.refreshSessionModel.update(
        { isRevoked: true },
        { where: { tokenHash } },
      );
    }
    return { statusCode: 204 };
  }

  private async createSession(
    userId: string,
    email: string,
    displayName: string,
    existingFamilyId?: string,
  ) {
    const accessToken = this.jwtService.sign({
      sub: userId,
      email,
      displayName,
    });

    const rawRefreshToken = this.jwtService.generateRandomToken();
    const tokenHash = this.jwtService.hashToken(rawRefreshToken);
    const familyId = existingFamilyId || crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    const session = await this.refreshSessionModel.create<RefreshSession>({
      userId,
      tokenHash,
      familyId,
      expiresAt,
      isRevoked: false,
    } as any);

    return {
      sessionId: session.id,
      accessToken,
      refreshToken: rawRefreshToken,
    };
  }
}
