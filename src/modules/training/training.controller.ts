import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { Response } from 'express';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ApiSuccessResponse } from '../../common/dto/api-response.dto';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { TrainingRegistrationStatus } from '../../database/schemas';
import {
  AdminCreateTraineeDto,
  AdminCreateTrainingRegistrationDto,
  AdminUpdateTraineeDto,
  AdminUpdateTrainingRegistrationDto,
  CompleteTrainingRegistrationDto,
  CreateTrainingBatchDto,
  CreateTrainingCourseDto,
  CreateTrainingRegistrationDto,
  ReviewTrainingRegistrationDto,
  UpdateTrainingBatchDto,
  UpdateTrainingCourseDto,
} from './dto/training.dto';
import { TrainingService } from './training.service';

class TrainingRegistrationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TrainingRegistrationStatus })
  @IsOptional()
  @IsEnum(TrainingRegistrationStatus)
  status?: TrainingRegistrationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  batchId?: string;
}

@ApiTags('Training Management')
@Controller({ version: '1' })
export class TrainingController {
  constructor(private readonly trainingService: TrainingService) {}

  @Public()
  @Get('training/courses')
  @ApiOperation({ summary: 'List published NDT training courses' })
  async findPublicCourses() {
    const data = await this.trainingService.findPublicCourses();
    return buildSuccessResponse(data, 'Training courses fetched successfully');
  }

  @Public()
  @Get('training/courses/:slug')
  @ApiOperation({ summary: 'Get training course details and upcoming open batches' })
  async findCourseBySlug(
    @Param('slug') slug: string,
  ): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.trainingService.findCourseBySlug(slug);
    return buildSuccessResponse(data, 'Training course fetched successfully');
  }

  @Public()
  @Get('training/batches')
  @ApiOperation({ summary: 'List published training batches' })
  async findPublicBatches(@Query('courseId') courseId?: string) {
    const data = await this.trainingService.findPublicBatches(courseId);
    return buildSuccessResponse(data, 'Training batches fetched successfully');
  }

  @Public()
  @Post('training/registrations')
  @ApiOperation({ summary: 'Submit candidate registration for an NDT training batch' })
  async register(@Body() dto: CreateTrainingRegistrationDto) {
    const data = await this.trainingService.registerCandidate(dto);
    return buildSuccessResponse(data, 'Training registration submitted successfully');
  }

  // Authenticated Trainee Portal endpoints
  @Get('training/portal/registrations')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List training registrations and certificates for signed-in trainee' })
  async findMyRegistrations(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.trainingService.findMyRegistrations(user);
    return buildSuccessResponse(data, 'Trainee registrations fetched successfully');
  }

  @Post('training/portal/registrations')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Submit training registration linked to signed-in trainee profile' })
  async registerAsTrainee(
    @Body() dto: CreateTrainingRegistrationDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.trainingService.registerCandidate(dto, userId);
    return buildSuccessResponse(data, 'Training registration submitted successfully');
  }

  @Get('training/portal/registrations/:id/certificate')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Download completion certificate PDF for signed-in trainee' })
  async downloadMyCertificate(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const { buffer, fileName } = await this.trainingService.generateCertificateForTrainee(id, user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(buffer);
  }

  // Admin endpoints
  @Get('admin/training/courses')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.read')
  async findAdminCourses() {
    const data = await this.trainingService.findAdminCourses();
    return buildSuccessResponse(data, 'Admin training courses fetched successfully');
  }

  @Post('admin/training/courses')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async createCourse(@Body() dto: CreateTrainingCourseDto) {
    const data = await this.trainingService.createCourse(dto);
    return buildSuccessResponse(data, 'Training course created successfully');
  }

  @Patch('admin/training/courses/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async updateCourse(@Param('id') id: string, @Body() dto: UpdateTrainingCourseDto) {
    const data = await this.trainingService.updateCourse(id, dto);
    return buildSuccessResponse(data, 'Training course updated successfully');
  }

  @Delete('admin/training/courses/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async deleteCourse(@Param('id') id: string) {
    await this.trainingService.deleteCourse(id);
    return buildSuccessResponse(null, 'Training course deleted successfully');
  }

  @Get('admin/training/batches')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.read')
  async findAdminBatches() {
    const data = await this.trainingService.findAdminBatches();
    return buildSuccessResponse(data, 'Admin training batches fetched successfully');
  }

  @Post('admin/training/batches')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async createBatch(@Body() dto: CreateTrainingBatchDto) {
    const data = await this.trainingService.createBatch(dto);
    return buildSuccessResponse(data, 'Training batch created successfully');
  }

  @Patch('admin/training/batches/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async updateBatch(@Param('id') id: string, @Body() dto: UpdateTrainingBatchDto) {
    const data = await this.trainingService.updateBatch(id, dto);
    return buildSuccessResponse(data, 'Training batch updated successfully');
  }

  @Delete('admin/training/batches/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async deleteBatch(@Param('id') id: string) {
    await this.trainingService.deleteBatch(id);
    return buildSuccessResponse(null, 'Training batch deleted successfully');
  }

  @Get('admin/training/registrations')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.read')
  async findAdminRegistrations(@Query() query: TrainingRegistrationsQueryDto) {
    const result = await this.trainingService.findAdminRegistrations(query);
    return buildSuccessResponse(
      result.items,
      'Training registrations fetched successfully',
      result.meta,
    );
  }

  @Post('admin/training/registrations')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async createAdminRegistration(
    @Body() dto: AdminCreateTrainingRegistrationDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.trainingService.createAdminRegistration(dto, userId);
    return buildSuccessResponse(data, 'Training registration created successfully');
  }

  @Patch('admin/training/registrations/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async updateAdminRegistration(
    @Param('id') id: string,
    @Body() dto: AdminUpdateTrainingRegistrationDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.trainingService.updateAdminRegistration(id, dto, userId);
    return buildSuccessResponse(data, 'Training registration updated successfully');
  }

  @Delete('admin/training/registrations/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  async deleteAdminRegistration(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    await this.trainingService.deleteAdminRegistration(id, userId);
    return buildSuccessResponse(null, 'Training registration deleted successfully');
  }

  @Patch('admin/training/registrations/:id/status')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.review')
  async reviewRegistration(
    @Param('id') id: string,
    @Body() dto: ReviewTrainingRegistrationDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.trainingService.reviewRegistration(id, dto, userId);
    return buildSuccessResponse(data, 'Training registration reviewed successfully');
  }

  @Patch('admin/training/registrations/:id/complete')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.review')
  @ApiOperation({ summary: 'Mark training completed and issue completion certificate' })
  async completeRegistration(
    @Param('id') id: string,
    @Body() dto: CompleteTrainingRegistrationDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.trainingService.completeRegistration(id, dto, userId);
    return buildSuccessResponse(data, 'Training completed and certificate issued successfully');
  }

  @Get('admin/training/registrations/:id/certificate')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.read')
  @ApiOperation({
    summary: 'Download trainee completion certificate PDF (Admin & Super Admin only)',
  })
  async downloadCertificateAsAdmin(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const { buffer, fileName } = await this.trainingService.generateCertificateForAdmin(id, user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(buffer);
  }

  @Get('admin/training/trainees')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.read')
  @ApiOperation({
    summary: 'List registered trainee profiles with enrollment & certificate details',
  })
  async findAdminTrainees(
    @Query() query: PaginationQueryDto,
  ): Promise<ApiSuccessResponse<Array<Record<string, unknown>>>> {
    const result = await this.trainingService.findAdminTrainees(query);
    return buildSuccessResponse(result.items, 'Trainees fetched successfully', result.meta);
  }

  @Get('admin/training/trainees/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.read')
  @ApiOperation({ summary: 'Get full trainee profile and training history' })
  async findAdminTraineeById(
    @Param('id') id: string,
  ): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.trainingService.findAdminTraineeById(id);
    return buildSuccessResponse(data, 'Trainee details fetched successfully');
  }

  @Post('admin/training/trainees')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  @ApiOperation({ summary: 'Create a trainee account (Admin and Super Admin only)' })
  async createAdminTrainee(
    @Body() dto: AdminCreateTraineeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.trainingService.createAdminTrainee(dto, user);
    return buildSuccessResponse(data, 'Trainee account created successfully');
  }

  @Patch('admin/training/trainees/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('training.manage')
  @ApiOperation({ summary: 'Update trainee profile and photo (Admin and Super Admin only)' })
  async updateAdminTrainee(
    @Param('id') id: string,
    @Body() dto: AdminUpdateTraineeDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.trainingService.updateAdminTrainee(id, dto, user);
    return buildSuccessResponse(data, 'Trainee account updated successfully');
  }
}
