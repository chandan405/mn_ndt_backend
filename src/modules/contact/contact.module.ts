import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { InjectModel, MongooseModule } from '@nestjs/mongoose';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Request } from 'express';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildPaginationMeta, buildSuccessResponse } from '../../common/utils/response.util';
import {
  ContactMessage,
  ContactMessageDocument,
  ContactMessageSchema,
  ContactMessageStatus,
} from '../../database/schemas';
import { NotificationsModule, NotificationsService } from '../notifications/notifications.module';

export class CreateContactMessageDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  company?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(3000)
  message!: string;
}

export class UpdateContactStatusDto {
  @ApiProperty({ enum: ContactMessageStatus })
  @IsEnum(ContactMessageStatus)
  status!: ContactMessageStatus;
}

@Injectable()
export class ContactService {
  constructor(
    @InjectModel(ContactMessage.name)
    private readonly contactModel: Model<ContactMessageDocument>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateContactMessageDto, ipAddress?: string) {
    const created = await this.contactModel.create({
      ...dto,
      email: dto.email.trim().toLowerCase(),
      ipAddress,
    });
    await this.notificationsService.notifyStaff({
      type: 'CONTACT_MESSAGE',
      title: `New Contact Message: ${created.subject}`,
      message: `${created.name} (${created.email}) sent a contact message.`,
      link: '/admin/enquiries',
    });
    return { id: created._id, status: created.status };
  }

  async findAdminAll(query: PaginationQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.contactModel.find().sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      this.contactModel.countDocuments(),
    ]);
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  }

  async updateStatus(id: string, status: ContactMessageStatus) {
    const updated = await this.contactModel
      .findByIdAndUpdate(id, { $set: { status } }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Contact message not found');
    return updated;
  }
}

@ApiTags('Contact')
@Controller({ version: '1' })
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Public()
  @Post('contact')
  @ApiOperation({ summary: 'Submit a general contact message (public)' })
  async submit(@Body() dto: CreateContactMessageDto, @Req() req: Request) {
    const data = await this.contactService.create(dto, req.ip);
    return buildSuccessResponse(data, 'Message received successfully');
  }

  @Get('admin/contact-messages')
  @ApiBearerAuth('access-token')
  @RequirePermissions('enquiries.read')
  async findAdmin(@Query() query: PaginationQueryDto) {
    const result = await this.contactService.findAdminAll(query);
    return buildSuccessResponse(result.items, 'Contact messages fetched successfully', result.meta);
  }

  @Patch('admin/contact-messages/:id/status')
  @ApiBearerAuth('access-token')
  @RequirePermissions('enquiries.update')
  async updateStatus(@Param('id') id: string, @Body() dto: UpdateContactStatusDto) {
    const data = await this.contactService.updateStatus(id, dto.status);
    return buildSuccessResponse(data, 'Contact message status updated');
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ContactMessage.name, schema: ContactMessageSchema }]),
    NotificationsModule,
  ],
  controllers: [ContactController],
  providers: [ContactService],
})
export class ContactModule {}
