import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  RefreshToken,
  RefreshTokenDocument,
  Role,
  RoleDocument,
  TrainingRegistration,
  TrainingRegistrationDocument,
  User,
  UserDocument,
  UserStatus,
  UserType,
} from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  ResetPasswordDto,
  TraineeSignupDto,
  UpdateTraineeProfileDto,
} from './dto/auth.dto';

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: AuthenticatedUser;
}

interface RequestContextMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly auditLogsService: AuditLogsService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(RefreshToken.name)
    private readonly refreshTokenModel: Model<RefreshTokenDocument>,
    @InjectModel(TrainingRegistration.name)
    private readonly trainingRegistrationModel: Model<TrainingRegistrationDocument>,
  ) {}

  async login(dto: LoginDto, meta: RequestContextMeta = {}): Promise<AuthTokensResponse> {
    return this.authenticateUser(dto, meta, 'STAFF');
  }

  async loginTrainee(dto: LoginDto, meta: RequestContextMeta = {}): Promise<AuthTokensResponse> {
    return this.authenticateUser(dto, meta, 'TRAINEE');
  }

  signupTrainee(dto: TraineeSignupDto, meta?: RequestContextMeta): Promise<AuthTokensResponse> {
    void dto;
    void meta;
    return Promise.reject(
      new ForbiddenException({
        message:
          'Public trainee registration is disabled. Only Super Admin or Admin can create trainee accounts.',
        errorCode: 'TRAINEE_SELF_SIGNUP_DISABLED',
      }),
    );
  }

  async getTraineeProfile(userId: string) {
    const user = await this.userModel.findOne({
      _id: userId,
      userType: UserType.TRAINEE,
      isDeleted: false,
    });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Trainee profile is not accessible for this account');
    }
    return this.serializeTraineeProfile(user);
  }

  async updateTraineeProfile(userId: string, dto: UpdateTraineeProfileDto) {
    const user = await this.userModel.findOne({
      _id: userId,
      userType: UserType.TRAINEE,
      isDeleted: false,
    });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Trainee profile is not accessible for this account');
    }

    if (dto.firstName !== undefined) user.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) user.lastName = dto.lastName.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim();
    if (dto.highestQualification !== undefined) {
      user.highestQualification = dto.highestQualification.trim() || undefined;
    }
    if (dto.companyOrOrganization !== undefined) {
      user.companyOrOrganization = dto.companyOrOrganization.trim() || undefined;
    }
    if (dto.ndtExperienceYears !== undefined) {
      user.ndtExperienceYears = dto.ndtExperienceYears;
    }
    if (dto.dateOfBirth !== undefined) {
      user.dateOfBirth = dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined;
    }
    if (dto.address !== undefined) user.address = dto.address.trim() || undefined;
    if (dto.city !== undefined) user.city = dto.city.trim() || undefined;
    if (dto.state !== undefined) user.state = dto.state.trim() || undefined;
    if (dto.profilePhotoUrl !== undefined) {
      user.profilePhotoUrl = dto.profilePhotoUrl.trim() || undefined;
    }

    await user.save();

    await this.auditLogsService.record({
      userId: user._id.toString(),
      userEmail: user.email,
      action: 'TRAINEE_PROFILE_UPDATED',
      resource: 'users',
      resourceId: user._id.toString(),
    });

    return this.serializeTraineeProfile(user);
  }

  private async authenticateUser(
    dto: LoginDto,
    meta: RequestContextMeta,
    portalScope: 'STAFF' | 'TRAINEE',
  ): Promise<AuthTokensResponse> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.userModel.findOne({ email, isDeleted: false }).select('+passwordHash');

    if (!user) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        errorCode: 'INVALID_CREDENTIALS',
      });
    }

    if (portalScope === 'TRAINEE' && user.userType !== UserType.TRAINEE) {
      throw new ForbiddenException({
        message: 'Staff accounts must sign in through the Admin Portal',
        errorCode: 'PORTAL_MISMATCH',
      });
    }
    if (portalScope === 'STAFF' && user.userType === UserType.TRAINEE) {
      throw new ForbiddenException({
        message: 'Trainee accounts must sign in through the Trainee Portal',
        errorCode: 'PORTAL_MISMATCH',
      });
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException({
        message: 'Account is inactive or suspended',
        errorCode: 'ACCOUNT_DISABLED',
      });
    }

    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      throw new ForbiddenException({
        message: 'Account temporarily locked due to repeated failed login attempts',
        errorCode: 'ACCOUNT_LOCKED',
      });
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      const maxAttempts = this.configService.get<number>('security.maxFailedLoginAttempts', 5);
      const lockoutMinutes = this.configService.get<number>('security.lockoutDurationMinutes', 15);
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= maxAttempts) {
        user.lockUntil = new Date(Date.now() + lockoutMinutes * 60_000);
      }
      await user.save();

      await this.auditLogsService.record({
        userId: user._id.toString(),
        userEmail: user.email,
        action: 'LOGIN_FAILED',
        resource: 'auth',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      throw new UnauthorizedException({
        message: 'Invalid email or password',
        errorCode: 'INVALID_CREDENTIALS',
      });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLoginAt = new Date();
    await user.save();

    if (user.userType === UserType.TRAINEE) {
      await this.linkRegistrationsToTrainee(user._id, email);
    }

    const authUser = await this.resolveUserClaims(user);
    const tokens = await this.issueTokenPair(authUser, undefined, meta);

    await this.auditLogsService.record({
      userId: authUser.userId,
      userEmail: authUser.email,
      action: portalScope === 'TRAINEE' ? 'TRAINEE_LOGIN_SUCCESS' : 'LOGIN_SUCCESS',
      resource: 'auth',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return tokens;
  }

  private async ensureTraineeRole() {
    const existing = await this.roleModel.findOne({ name: 'TRAINEE' });
    if (existing) {
      return existing;
    }
    return this.roleModel.findOneAndUpdate(
      { name: 'TRAINEE' },
      {
        $setOnInsert: {
          name: 'TRAINEE',
          displayName: 'Training Candidate / Trainee',
          description:
            'Authenticated trainee account for profile management, course tracking, and certificate downloads.',
          permissionCodes: [],
          isSystemRole: true,
          isActive: true,
        },
      },
      { upsert: true, new: true },
    );
  }

  private async linkRegistrationsToTrainee(userId: Types.ObjectId, email: string): Promise<void> {
    await this.trainingRegistrationModel.updateMany(
      { email: email.toLowerCase(), userId: { $exists: false } },
      { $set: { userId } },
    );
  }

  private serializeTraineeProfile(user: UserDocument) {
    return {
      _id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      highestQualification: user.highestQualification,
      companyOrOrganization: user.companyOrOrganization,
      ndtExperienceYears: user.ndtExperienceYears ?? 0,
      dateOfBirth: user.dateOfBirth,
      address: user.address,
      city: user.city,
      state: user.state,
      profilePhotoUrl: user.profilePhotoUrl,
      status: user.status,
      userType: user.userType,
      lastLoginAt: user.lastLoginAt,
    };
  }

  async refresh(rawToken: string, meta: RequestContextMeta = {}): Promise<AuthTokensResponse> {
    if (!rawToken) {
      throw new UnauthorizedException({
        message: 'Refresh token is required',
        errorCode: 'REFRESH_TOKEN_MISSING',
      });
    }

    const tokenHash = this.hashToken(rawToken);
    const stored = await this.refreshTokenModel.findOne({ tokenHash });

    if (!stored) {
      throw new UnauthorizedException({
        message: 'Invalid refresh token',
        errorCode: 'INVALID_REFRESH_TOKEN',
      });
    }

    // Reuse detection: if a rotated/revoked token is replayed, revoke entire family
    if (stored.revokedAt) {
      await this.refreshTokenModel.updateMany(
        { familyId: stored.familyId, revokedAt: { $exists: false } },
        { $set: { revokedAt: new Date() } },
      );
      throw new UnauthorizedException({
        message: 'Refresh token reuse detected. Session family revoked.',
        errorCode: 'REFRESH_TOKEN_REUSE',
      });
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException({
        message: 'Refresh token has expired',
        errorCode: 'REFRESH_TOKEN_EXPIRED',
      });
    }

    const user = await this.userModel.findOne({ _id: stored.userId, isDeleted: false });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is not active');
    }

    const authUser = await this.resolveUserClaims(user);
    const nextPair = await this.issueTokenPair(authUser, stored.familyId, meta);

    stored.revokedAt = new Date();
    stored.replacedByTokenHash = this.hashToken(nextPair.refreshToken);
    await stored.save();

    return nextPair;
  }

  async logout(rawToken?: string, userId?: string): Promise<void> {
    if (rawToken) {
      const tokenHash = this.hashToken(rawToken);
      await this.refreshTokenModel.updateOne({ tokenHash }, { $set: { revokedAt: new Date() } });
    }
    if (userId) {
      await this.auditLogsService.record({
        userId,
        action: 'LOGOUT',
        resource: 'auth',
      });
    }
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.userModel.findOne({ email, isDeleted: false });
    if (!user) {
      return; // Prevent user enumeration
    }

    const rawResetToken = randomBytes(32).toString('hex');
    user.passwordResetTokenHash = this.hashToken(rawResetToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60_000);
    await user.save();

    await this.emailService.sendEmail({
      to: user.email,
      subject: 'Malla NDT Admin Password Reset Request',
      templateName: 'password-reset',
      html: `<p>Hello ${user.firstName},</p><p>Use the reset token below within 30 minutes to reset your password:</p><p><code>${rawResetToken}</code></p>`,
      metadata: { userId: user._id.toString() },
    });
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const tokenHash = this.hashToken(dto.token);
    const user = await this.userModel
      .findOne({
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { $gt: new Date() },
        isDeleted: false,
      })
      .select('+passwordHash');

    if (!user) {
      throw new BadRequestException({
        message: 'Invalid or expired password reset token',
        errorCode: 'INVALID_RESET_TOKEN',
      });
    }

    const rounds = this.configService.get<number>('security.bcryptRounds', 12);
    user.passwordHash = await bcrypt.hash(dto.newPassword, rounds);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordChangedAt = new Date();
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    await this.refreshTokenModel.updateMany(
      { userId: user._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );

    await this.auditLogsService.record({
      userId: user._id.toString(),
      userEmail: user.email,
      action: 'PASSWORD_RESET',
      resource: 'auth',
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userModel
      .findOne({ _id: userId, isDeleted: false })
      .select('+passwordHash');

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const matches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestException({
        message: 'Current password is incorrect',
        errorCode: 'INVALID_CURRENT_PASSWORD',
      });
    }

    const rounds = this.configService.get<number>('security.bcryptRounds', 12);
    user.passwordHash = await bcrypt.hash(dto.newPassword, rounds);
    user.passwordChangedAt = new Date();
    await user.save();

    await this.refreshTokenModel.updateMany(
      { userId: user._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );

    await this.auditLogsService.record({
      userId: user._id.toString(),
      userEmail: user.email,
      action: 'PASSWORD_CHANGED',
      resource: 'auth',
    });
  }

  async getProfile(userId: string): Promise<AuthenticatedUser> {
    const user = await this.userModel.findOne({ _id: userId, isDeleted: false });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is inactive or not found');
    }
    return this.resolveUserClaims(user);
  }

  private async resolveUserClaims(user: UserDocument): Promise<AuthenticatedUser> {
    const roles = await this.roleModel.find({ _id: { $in: user.roleIds }, isActive: true }).lean();

    const roleNames = roles.map((r) => r.name);
    const revokedSet = new Set<string>(user.revokedPermissions ?? []);
    const permissionSet = new Set<string>(user.directPermissions ?? []);
    for (const role of roles) {
      for (const perm of role.permissionCodes ?? []) {
        permissionSet.add(perm);
      }
    }
    if (!roleNames.includes('SUPER_ADMIN')) {
      for (const revoked of revokedSet) {
        permissionSet.delete(revoked);
      }
    }

    return {
      userId: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: roleNames,
      permissions: Array.from(permissionSet),
      userType: user.userType,
    };
  }

  private async issueTokenPair(
    authUser: AuthenticatedUser,
    existingFamilyId?: string,
    meta: RequestContextMeta = {},
  ): Promise<AuthTokensResponse> {
    const expiresIn = this.configService.get<string>('security.jwtAccessExpiresIn', '15m');
    const accessSecret = this.configService.get<string>(
      'security.jwtAccessSecret',
      'dev-only-change-in-production-access-secret-key',
    );

    const accessToken = await this.jwtService.signAsync(
      {
        sub: authUser.userId,
        email: authUser.email,
        firstName: authUser.firstName,
        lastName: authUser.lastName,
        roles: authUser.roles,
        permissions: authUser.permissions,
        userType: authUser.userType,
      },
      {
        secret: accessSecret,
        expiresIn: expiresIn as never,
      },
    );

    const rawRefreshToken = randomBytes(48).toString('hex');
    const familyId = existingFamilyId ?? randomBytes(16).toString('hex');
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60_000);

    await this.refreshTokenModel.create({
      userId: new Types.ObjectId(authUser.userId),
      tokenHash: this.hashToken(rawRefreshToken),
      familyId,
      expiresAt: refreshExpiresAt,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn,
      user: authUser,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
