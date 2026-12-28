import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Model, Types } from 'mongoose';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta } from '../../common/utils/response.util';
import { escapeRegex } from '../../common/utils/slug.util';
import {
  Permission,
  PermissionDocument,
  Role,
  RoleDocument,
  User,
  UserDocument,
  UserStatus,
  UserType,
} from '../../database/schemas';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly configService: ConfigService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(Permission.name) private readonly permissionModel: Model<PermissionDocument>,
  ) {}

  async findAll(query: PaginationQueryDto) {
    const filter: Record<string, unknown> = {
      isDeleted: false,
      userType: { $ne: UserType.TRAINEE },
    };
    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter['$or'] = [{ email: regex }, { firstName: regex }, { lastName: regex }];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.userModel
        .find(filter)
        .populate('roleIds', 'name displayName permissionCodes')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);

    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async getAssignableRoles(actor?: AuthenticatedUser) {
    const isSuperAdmin = actor?.roles.includes('SUPER_ADMIN') ?? false;
    const filter: Record<string, unknown> = { isActive: true };
    if (!isSuperAdmin) {
      filter['name'] = { $ne: 'SUPER_ADMIN' };
    }
    return this.roleModel
      .find(filter)
      .select('name displayName description isSystemRole permissionCodes')
      .sort({ isSystemRole: -1, name: 1 })
      .lean();
  }

  async getAssignablePermissions() {
    return this.permissionModel.find().sort({ module: 1, code: 1 }).lean();
  }

  async findById(id: string) {
    const user = await this.userModel
      .findOne({ _id: id, isDeleted: false })
      .populate('roleIds', 'name displayName permissionCodes')
      .lean();
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  private async validateRoleIds(roleIds: string[], actor?: AuthenticatedUser) {
    if (roleIds.length === 0) {
      throw new BadRequestException('At least one role must be assigned to the user');
    }
    const roles = await this.roleModel
      .find({ _id: { $in: roleIds.map((rid) => new Types.ObjectId(rid)) }, isActive: true })
      .lean();
    if (roles.length !== new Set(roleIds).size) {
      throw new BadRequestException('One or more selected roles are invalid or inactive');
    }
    const isSuperAdmin = actor?.roles.includes('SUPER_ADMIN') ?? false;
    if (!isSuperAdmin && roles.some((r) => r.name === 'SUPER_ADMIN')) {
      throw new ForbiddenException('Only SUPER_ADMIN can assign the SUPER_ADMIN role');
    }
    return roles;
  }

  async create(dto: CreateUserDto, actor?: AuthenticatedUser) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userModel.findOne({ email });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    await this.validateRoleIds(dto.roleIds, actor);

    const rounds = this.configService.get<number>('security.bcryptRounds', 12);
    const passwordHash = await bcrypt.hash(dto.password, rounds);

    const created = await this.userModel.create({
      email,
      passwordHash,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      phone: dto.phone?.trim(),
      roleIds: dto.roleIds.map((id) => new Types.ObjectId(id)),
      directPermissions: dto.directPermissions ?? [],
      revokedPermissions: dto.revokedPermissions ?? [],
      status: dto.status ?? UserStatus.ACTIVE,
      userType: UserType.STAFF,
    });

    return this.findById(created._id.toString());
  }

  async update(id: string, dto: UpdateUserDto, actor?: AuthenticatedUser) {
    const target = await this.userModel
      .findOne({ _id: id, isDeleted: false })
      .populate('roleIds', 'name')
      .lean();
    if (!target) {
      throw new NotFoundException('User not found');
    }

    const targetIsSuperAdmin = ((target.roleIds as unknown as Array<{ name?: string }>) ?? []).some(
      (r) => r?.name === 'SUPER_ADMIN',
    );
    const actorIsSuperAdmin = actor?.roles.includes('SUPER_ADMIN') ?? false;

    if (targetIsSuperAdmin && !actorIsSuperAdmin) {
      throw new ForbiddenException('Only SUPER_ADMIN can modify a SUPER_ADMIN account');
    }

    const updatePayload: Record<string, unknown> = {};
    if (dto.email !== undefined) {
      const normalizedEmail = dto.email.trim().toLowerCase();
      if (normalizedEmail !== target.email) {
        const dup = await this.userModel.findOne({
          email: normalizedEmail,
          _id: { $ne: target._id },
        });
        if (dup) {
          throw new ConflictException('A user with this email already exists');
        }
        updatePayload['email'] = normalizedEmail;
      }
    }
    if (dto.password !== undefined && dto.password.trim()) {
      const rounds = this.configService.get<number>('security.bcryptRounds', 12);
      updatePayload['passwordHash'] = await bcrypt.hash(dto.password, rounds);
      updatePayload['passwordChangedAt'] = new Date();
    }
    if (dto.firstName !== undefined) updatePayload['firstName'] = dto.firstName.trim();
    if (dto.lastName !== undefined) updatePayload['lastName'] = dto.lastName.trim();
    if (dto.phone !== undefined) updatePayload['phone'] = dto.phone.trim();
    if (dto.roleIds !== undefined) {
      const assignedRoles = await this.validateRoleIds(dto.roleIds, actor);
      if (
        targetIsSuperAdmin &&
        actor?.userId === id &&
        !assignedRoles.some((r) => r.name === 'SUPER_ADMIN')
      ) {
        throw new BadRequestException('You cannot remove SUPER_ADMIN from your own account');
      }
      updatePayload['roleIds'] = dto.roleIds.map((rid) => new Types.ObjectId(rid));
    }
    if (dto.directPermissions !== undefined) {
      updatePayload['directPermissions'] = dto.directPermissions;
    }
    if (dto.revokedPermissions !== undefined) {
      updatePayload['revokedPermissions'] = dto.revokedPermissions;
    }
    if (dto.status !== undefined) {
      if (actor?.userId === id && dto.status !== UserStatus.ACTIVE) {
        throw new BadRequestException('You cannot deactivate or suspend your own account');
      }
      updatePayload['status'] = dto.status;
    }

    const updated = await this.userModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: updatePayload }, { new: true })
      .populate('roleIds', 'name displayName permissionCodes')
      .lean();

    if (!updated) {
      throw new NotFoundException('User not found');
    }
    return updated;
  }

  async softDelete(id: string, actor?: AuthenticatedUser): Promise<void> {
    if (actor?.userId === id) {
      throw new BadRequestException('You cannot delete your own account');
    }

    const target = await this.userModel
      .findOne({ _id: id, isDeleted: false })
      .populate('roleIds', 'name')
      .lean();
    if (!target) {
      throw new NotFoundException('User not found');
    }

    const targetIsSuperAdmin = ((target.roleIds as unknown as Array<{ name?: string }>) ?? []).some(
      (r) => r?.name === 'SUPER_ADMIN',
    );

    if (targetIsSuperAdmin) {
      if (!actor?.roles.includes('SUPER_ADMIN')) {
        throw new ForbiddenException('Only SUPER_ADMIN can delete a SUPER_ADMIN account');
      }
      const superRole = await this.roleModel.findOne({ name: 'SUPER_ADMIN' }).lean();
      if (superRole) {
        const superAdminCount = await this.userModel.countDocuments({
          roleIds: superRole._id,
          isDeleted: false,
          status: UserStatus.ACTIVE,
        });
        if (superAdminCount <= 1) {
          throw new BadRequestException('At least one active SUPER_ADMIN account must remain');
        }
      }
    }

    const res = await this.userModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), status: UserStatus.INACTIVE } },
    );
    if (res.matchedCount === 0) {
      throw new NotFoundException('User not found');
    }
  }
}
