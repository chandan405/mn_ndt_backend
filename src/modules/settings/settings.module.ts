import { Body, Controller, Get, Injectable, Module, Param, Put } from '@nestjs/common';
import { InjectModel, MongooseModule } from '@nestjs/mongoose';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Model, Types } from 'mongoose';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import {
  SystemSetting,
  SystemSettingCategory,
  SystemSettingDocument,
  SystemSettingSchema,
} from '../../database/schemas';

export class UpsertSettingDto {
  @ApiProperty()
  value!: unknown;

  @ApiPropertyOptional({ enum: SystemSettingCategory })
  @IsOptional()
  @IsEnum(SystemSettingCategory)
  category?: SystemSettingCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isSensitive?: boolean;
}

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(SystemSetting.name)
    private readonly settingModel: Model<SystemSettingDocument>,
  ) {}

  findAll() {
    return this.settingModel.find({ isSensitive: false }).sort({ category: 1, key: 1 }).lean();
  }

  upsert(key: string, dto: UpsertSettingDto, userId: string) {
    return this.settingModel
      .findOneAndUpdate(
        { key },
        {
          $set: {
            key,
            value: dto.value,
            category: dto.category ?? SystemSettingCategory.GENERAL,
            description: dto.description,
            isSensitive: dto.isSensitive ?? false,
            updatedBy: new Types.ObjectId(userId),
          },
        },
        { upsert: true, new: true },
      )
      .lean();
  }
}

@ApiTags('Admin Settings')
@ApiBearerAuth('access-token')
@Controller({ path: 'admin/settings', version: '1' })
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @RequirePermissions('settings.manage')
  @ApiOperation({ summary: 'List non-sensitive system settings' })
  async findAll() {
    const data = await this.settingsService.findAll();
    return buildSuccessResponse(data, 'Settings fetched successfully');
  }

  @Put(':key')
  @RequirePermissions('settings.manage')
  async upsert(
    @Param('key') key: string,
    @Body() dto: UpsertSettingDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.settingsService.upsert(key, dto, userId);
    return buildSuccessResponse(data, 'Setting saved successfully');
  }
}

@Module({
  imports: [MongooseModule.forFeature([{ name: SystemSetting.name, schema: SystemSettingSchema }])],
  controllers: [SettingsController],
  providers: [SettingsService],
})
export class SettingsModule {}
