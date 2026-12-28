import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import {
  RefreshToken,
  Role,
  TrainingRegistration,
  User,
  UserStatus,
  UserType,
} from '../../database/schemas';
import { EmailService } from '../../integrations/email/email.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let userModel: { findOne: jest.Mock; create: jest.Mock };
  let roleModel: { find: jest.Mock; findOne: jest.Mock; findOneAndUpdate: jest.Mock };
  let refreshTokenModel: { create: jest.Mock; findOne: jest.Mock; updateMany: jest.Mock };
  let registrationModel: { updateMany: jest.Mock };

  beforeEach(async () => {
    userModel = { findOne: jest.fn(), create: jest.fn() };
    roleModel = { find: jest.fn(), findOne: jest.fn(), findOneAndUpdate: jest.fn() };
    refreshTokenModel = {
      create: jest.fn().mockResolvedValue({}),
      findOne: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({}),
    };
    registrationModel = { updateMany: jest.fn().mockResolvedValue({}) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: { signAsync: jest.fn().mockResolvedValue('jwt-token') } },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((_key: string, def: unknown) => def),
          },
        },
        { provide: EmailService, useValue: { sendEmail: jest.fn().mockResolvedValue({}) } },
        { provide: AuditLogsService, useValue: { record: jest.fn().mockResolvedValue({}) } },
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Role.name), useValue: roleModel },
        { provide: getModelToken(RefreshToken.name), useValue: refreshTokenModel },
        { provide: getModelToken(TrainingRegistration.name), useValue: registrationModel },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should issue access and refresh tokens on valid login', async () => {
    const passwordHash = await bcrypt.hash('ValidPass@123', 4);
    const userId = new Types.ObjectId();
    const roleId = new Types.ObjectId();
    const save = jest.fn().mockResolvedValue(undefined);

    userModel.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: userId,
        email: 'admin@mallandt.local',
        passwordHash,
        firstName: 'Admin',
        lastName: 'User',
        roleIds: [roleId],
        directPermissions: [],
        status: UserStatus.ACTIVE,
        userType: UserType.STAFF,
        failedLoginAttempts: 0,
        save,
      }),
    });

    roleModel.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([{ name: 'ADMIN', permissionCodes: ['dashboard.read'] }]),
    });

    const result = await service.login({
      email: 'admin@mallandt.local',
      password: 'ValidPass@123',
    });

    expect(result.accessToken).toBe('jwt-token');
    expect(result.refreshToken).toBeTruthy();
    expect(result.user.roles).toContain('ADMIN');
    expect(save).toHaveBeenCalled();
    expect(refreshTokenModel.create).toHaveBeenCalled();
  });

  it('should reject invalid password and increment failedLoginAttempts', async () => {
    const passwordHash = await bcrypt.hash('ValidPass@123', 4);
    const save = jest.fn().mockResolvedValue(undefined);
    const userDoc = {
      _id: new Types.ObjectId(),
      email: 'admin@mallandt.local',
      passwordHash,
      status: UserStatus.ACTIVE,
      failedLoginAttempts: 0,
      save,
    };

    userModel.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue(userDoc),
    });

    await expect(
      service.login({ email: 'admin@mallandt.local', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(userDoc.failedLoginAttempts).toBe(1);
    expect(save).toHaveBeenCalled();
  });

  it('should block login when account is locked', async () => {
    userModel.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: new Types.ObjectId(),
        email: 'admin@mallandt.local',
        status: UserStatus.ACTIVE,
        lockUntil: new Date(Date.now() + 60_000),
      }),
    });

    await expect(service.login({ email: 'admin@mallandt.local', password: 'any' })).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should revoke entire token family on refresh token reuse', async () => {
    refreshTokenModel.findOne.mockResolvedValue({
      familyId: 'fam-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(service.refresh('replayed-token')).rejects.toThrow(UnauthorizedException);
    expect(refreshTokenModel.updateMany).toHaveBeenCalledWith(
      { familyId: 'fam-1', revokedAt: { $exists: false } },
      expect.any(Object),
    );
  });

  it('should exclude revokedPermissions from role permissions in getProfile', async () => {
    const userId = new Types.ObjectId();
    const roleId = new Types.ObjectId();

    userModel.findOne.mockResolvedValue({
      _id: userId,
      email: 'staff@mallandt.local',
      firstName: 'Staff',
      lastName: 'User',
      roleIds: [roleId],
      directPermissions: ['reports.read'],
      revokedPermissions: ['users.manage'],
      status: UserStatus.ACTIVE,
      userType: UserType.STAFF,
    });
    roleModel.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([
        {
          name: 'ADMIN',
          permissionCodes: ['dashboard.read', 'users.manage', 'enquiries.read'],
        },
      ]),
    });

    const profile = await service.getProfile(userId.toString());
    expect(profile.permissions).toContain('dashboard.read');
    expect(profile.permissions).toContain('enquiries.read');
    expect(profile.permissions).toContain('reports.read');
    expect(profile.permissions).not.toContain('users.manage');
  });

  it('should reject public trainee self-signup because only Admin or Super Admin can create trainee accounts', async () => {
    await expect(
      service.signupTrainee({
        firstName: 'Aarav',
        lastName: 'Sharma',
        email: 'trainee@example.com',
        phone: '+91 9876543210',
        password: 'Trainee@2026!',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject trainee credentials on staff login endpoint', async () => {
    userModel.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: new Types.ObjectId(),
        email: 'trainee@example.com',
        status: UserStatus.ACTIVE,
        userType: UserType.TRAINEE,
      }),
    });

    await expect(
      service.login({ email: 'trainee@example.com', password: 'Trainee@2026!' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
