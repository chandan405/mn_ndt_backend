import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, RoleDocument, User, UserDocument } from '../../database/schemas';
import { CreateRoleDto, UpdateRoleDto } from './dto/roles.dto';

export interface RoleWithUserCount {
  _id: string;
  name: string;
  displayName: string;
  description?: string;
  permissionCodes: string[];
  isSystemRole: boolean;
  isActive: boolean;
  userCount: number;
}

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async findAll(): Promise<RoleWithUserCount[]> {
    const [roles, activeUsers] = await Promise.all([
      this.roleModel.find().sort({ isSystemRole: -1, name: 1 }).lean(),
      this.userModel.find({ isDeleted: false }).select('roleIds').lean(),
    ]);

    const counts = new Map<string, number>();
    for (const u of activeUsers) {
      for (const rid of u.roleIds ?? []) {
        const key = rid.toString();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }

    return roles.map((role) => ({
      _id: role._id.toString(),
      name: role.name,
      displayName: role.displayName,
      description: role.description,
      permissionCodes: role.permissionCodes ?? [],
      isSystemRole: role.isSystemRole,
      isActive: role.isActive,
      userCount: counts.get(role._id.toString()) ?? 0,
    }));
  }

  async create(dto: CreateRoleDto) {
    const name = dto.name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_]+/g, '_');
    if (!name) {
      throw new BadRequestException('Role key cannot be empty');
    }
    const existing = await this.roleModel.findOne({ name });
    if (existing) {
      throw new ConflictException(`Role ${name} already exists`);
    }

    const permissionCodes = Array.from(
      new Set(dto.permissionCodes.map((p) => p.trim()).filter((p) => p && p !== '*')),
    );

    return this.roleModel.create({
      name,
      displayName: dto.displayName.trim(),
      description: dto.description?.trim(),
      permissionCodes,
      isSystemRole: false,
      isActive: true,
    });
  }

  async update(id: string, dto: UpdateRoleDto) {
    const existing = await this.roleModel.findById(id);
    if (!existing) {
      throw new NotFoundException('Role not found');
    }

    const updatePayload: Record<string, unknown> = {};
    if (dto.displayName !== undefined) updatePayload['displayName'] = dto.displayName.trim();
    if (dto.description !== undefined) updatePayload['description'] = dto.description.trim();

    if (existing.name === 'SUPER_ADMIN') {
      if (dto.isActive === false) {
        throw new BadRequestException('SUPER_ADMIN role cannot be deactivated');
      }
      if (dto.permissionCodes !== undefined && !dto.permissionCodes.includes('*')) {
        throw new BadRequestException('SUPER_ADMIN must retain wildcard (*) access');
      }
    }

    if (dto.permissionCodes !== undefined) {
      updatePayload['permissionCodes'] =
        existing.name === 'SUPER_ADMIN'
          ? ['*']
          : Array.from(
              new Set(dto.permissionCodes.map((p) => p.trim()).filter((p) => p && p !== '*')),
            );
    }

    if (dto.isActive !== undefined) {
      updatePayload['isActive'] = dto.isActive;
    }

    const updated = await this.roleModel
      .findByIdAndUpdate(id, { $set: updatePayload }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException('Role not found');
    }
    return updated;
  }

  async remove(id: string): Promise<void> {
    const role = await this.roleModel.findById(id);
    if (!role) {
      throw new NotFoundException('Role not found');
    }
    if (role.isSystemRole) {
      throw new BadRequestException('System roles cannot be deleted');
    }
    const assignedCount = await this.userModel.countDocuments({
      roleIds: role._id,
      isDeleted: false,
    });
    if (assignedCount > 0) {
      throw new BadRequestException(
        `Cannot delete role ${role.name} while ${assignedCount} active user(s) hold it`,
      );
    }
    await this.roleModel.deleteOne({ _id: role._id });
  }
}
