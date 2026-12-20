import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CompanyProfile,
  CompanyProfileDocument,
  Location,
  LocationDocument,
} from '../../database/schemas';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { UpdateCompanyProfileDto, UpsertLocationDto } from './dto/company.dto';

@Injectable()
export class CompanyService {
  constructor(
    @InjectModel(CompanyProfile.name)
    private readonly companyModel: Model<CompanyProfileDocument>,
    @InjectModel(Location.name) private readonly locationModel: Model<LocationDocument>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getPublicProfile(): Promise<Record<string, unknown>> {
    const [profile, locations] = await Promise.all([
      this.companyModel.findOne({ isActive: true }).select('-verificationNotes').lean(),
      this.locationModel.find({ isActive: true }).sort({ isPrimary: -1, name: 1 }).lean(),
    ]);

    if (!profile) {
      throw new NotFoundException('Company profile not initialized');
    }
    return { ...profile, locations };
  }

  async getVisionMission() {
    const profile = await this.companyModel
      .findOne({ isActive: true })
      .select('companyName tagline vision mission qualityPolicy safetyCommitment')
      .lean();
    if (!profile) {
      throw new NotFoundException('Company profile not initialized');
    }
    return profile;
  }

  async getLocations() {
    return this.locationModel.find({ isActive: true }).sort({ isPrimary: -1, name: 1 }).lean();
  }

  async getAdminProfile() {
    const [profile, locations] = await Promise.all([
      this.companyModel.findOne({ isActive: true }).lean(),
      this.locationModel.find().sort({ isPrimary: -1, name: 1 }).lean(),
    ]);
    return { profile, locations };
  }

  async updateProfile(dto: UpdateCompanyProfileDto, userId: string) {
    const updated = await this.companyModel
      .findOneAndUpdate(
        { isActive: true },
        { $set: { ...dto, updatedBy: new Types.ObjectId(userId) } },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException('Company profile not found');
    }

    await this.auditLogsService.record({
      userId,
      action: 'COMPANY_PROFILE_UPDATED',
      resource: 'company_profiles',
      resourceId: updated._id.toString(),
    });
    return updated;
  }

  async createLocation(dto: UpsertLocationDto, userId: string) {
    const created = await this.locationModel.create(dto);
    await this.auditLogsService.record({
      userId,
      action: 'LOCATION_CREATED',
      resource: 'locations',
      resourceId: created._id.toString(),
    });
    return created;
  }

  async updateLocation(id: string, dto: Partial<UpsertLocationDto>, userId: string) {
    const updated = await this.locationModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException('Location not found');
    }
    await this.auditLogsService.record({
      userId,
      action: 'LOCATION_UPDATED',
      resource: 'locations',
      resourceId: id,
    });
    return updated;
  }
}
