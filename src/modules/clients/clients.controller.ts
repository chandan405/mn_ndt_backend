import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { toSlug } from '../../common/utils/slug.util';
import {
  Client,
  ClientDocument,
  ClientVerificationStatus,
  Testimonial,
  TestimonialDocument,
} from '../../database/schemas';
import {
  UpdateClientDto,
  UpdateTestimonialDto,
  UpsertClientDto,
  UpsertTestimonialDto,
} from './dto/clients.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectModel(Client.name) private readonly clientModel: Model<ClientDocument>,
    @InjectModel(Testimonial.name) private readonly testimonialModel: Model<TestimonialDocument>,
  ) {}

  findPublicClients() {
    return this.clientModel
      .find({
        isPublished: true,
        verificationStatus: ClientVerificationStatus.VERIFIED,
        isDeleted: false,
      })
      .sort({ displayOrder: 1, name: 1 })
      .lean();
  }

  findAdminClients() {
    return this.clientModel.find({ isDeleted: false }).sort({ displayOrder: 1, name: 1 }).lean();
  }

  async createClient(dto: UpsertClientDto) {
    const slug = toSlug(dto.name);
    const exists = await this.clientModel.findOne({ slug });
    if (exists) throw new ConflictException('Client with this name already exists');
    return this.clientModel.create({ ...dto, slug });
  }

  async updateClient(id: string, dto: Partial<UpsertClientDto>) {
    const updated = await this.clientModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Client not found');
    return updated;
  }

  async removeClient(id: string) {
    const res = await this.clientModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Client not found');
  }

  findPublicTestimonials() {
    return this.testimonialModel
      .find({ isPublished: true, isVerified: true, isDeleted: false })
      .sort({ displayOrder: 1 })
      .lean();
  }

  findAdminTestimonials() {
    return this.testimonialModel.find({ isDeleted: false }).sort({ displayOrder: 1 }).lean();
  }

  createTestimonial(dto: UpsertTestimonialDto) {
    return this.testimonialModel.create(dto);
  }

  async updateTestimonial(id: string, dto: Partial<UpsertTestimonialDto>) {
    const updated = await this.testimonialModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Testimonial not found');
    return updated;
  }
}

@ApiTags('Clients & Testimonials')
@Controller({ version: '1' })
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Public()
  @Get('clients')
  @ApiOperation({ summary: 'List verified and published clients' })
  async findPublicClients() {
    const data = await this.clientsService.findPublicClients();
    return buildSuccessResponse(data, 'Verified clients fetched successfully');
  }

  @Public()
  @Get('testimonials')
  @ApiOperation({ summary: 'List verified and published testimonials' })
  async findPublicTestimonials() {
    const data = await this.clientsService.findPublicTestimonials();
    return buildSuccessResponse(data, 'Testimonials fetched successfully');
  }

  @Get('admin/clients')
  @ApiBearerAuth('access-token')
  @RequirePermissions('clients.manage')
  @ApiOperation({ summary: 'List all clients including pending confirmation (Admin)' })
  async findAdminClients() {
    const data = await this.clientsService.findAdminClients();
    return buildSuccessResponse(data, 'Admin clients fetched successfully');
  }

  @Post('admin/clients')
  @ApiBearerAuth('access-token')
  @RequirePermissions('clients.manage')
  async createClient(@Body() dto: UpsertClientDto) {
    const data = await this.clientsService.createClient(dto);
    return buildSuccessResponse(data, 'Client created successfully');
  }

  @Patch('admin/clients/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('clients.manage')
  async updateClient(@Param('id') id: string, @Body() dto: UpdateClientDto) {
    const data = await this.clientsService.updateClient(id, dto);
    return buildSuccessResponse(data, 'Client updated successfully');
  }

  @Delete('admin/clients/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('clients.manage')
  async removeClient(@Param('id') id: string) {
    await this.clientsService.removeClient(id);
    return buildSuccessResponse(null, 'Client removed successfully');
  }

  @Get('admin/testimonials')
  @ApiBearerAuth('access-token')
  @RequirePermissions('clients.manage')
  async findAdminTestimonials() {
    const data = await this.clientsService.findAdminTestimonials();
    return buildSuccessResponse(data, 'Admin testimonials fetched successfully');
  }

  @Post('admin/testimonials')
  @ApiBearerAuth('access-token')
  @RequirePermissions('clients.manage')
  async createTestimonial(@Body() dto: UpsertTestimonialDto) {
    const data = await this.clientsService.createTestimonial(dto);
    return buildSuccessResponse(data, 'Testimonial created successfully');
  }

  @Patch('admin/testimonials/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('clients.manage')
  async updateTestimonial(@Param('id') id: string, @Body() dto: UpdateTestimonialDto) {
    const data = await this.clientsService.updateTestimonial(id, dto);
    return buildSuccessResponse(data, 'Testimonial updated successfully');
  }
}
