import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ApiSuccessResponse } from '../../common/dto/api-response.dto';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { CompanyService } from './company.service';
import { UpdateCompanyProfileDto, UpdateLocationDto, UpsertLocationDto } from './dto/company.dto';

@ApiTags('Company')
@Controller({ version: '1' })
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Public()
  @Get('company/profile')
  @ApiOperation({ summary: 'Get public Malla NDT company profile and office locations' })
  async getPublicProfile(): Promise<ApiSuccessResponse<Record<string, unknown>>> {
    const data = await this.companyService.getPublicProfile();
    return buildSuccessResponse(data, 'Company profile fetched successfully');
  }

  @Public()
  @Get('company/vision-mission')
  @ApiOperation({ summary: 'Get vision, mission, quality policy, and safety commitment' })
  async getVisionMission() {
    const data = await this.companyService.getVisionMission();
    return buildSuccessResponse(data, 'Vision and mission fetched successfully');
  }

  @Public()
  @Get('company/locations')
  @ApiOperation({ summary: 'Get active office locations' })
  async getLocations() {
    const data = await this.companyService.getLocations();
    return buildSuccessResponse(data, 'Locations fetched successfully');
  }

  @Get('admin/company/profile')
  @ApiBearerAuth('access-token')
  @RequirePermissions('company.read')
  @ApiOperation({ summary: 'Get full company profile including verification notes (Admin)' })
  async getAdminProfile() {
    const data = await this.companyService.getAdminProfile();
    return buildSuccessResponse(data, 'Admin company profile fetched successfully');
  }

  @Patch('admin/company/profile')
  @ApiBearerAuth('access-token')
  @RequirePermissions('company.update')
  @ApiOperation({ summary: 'Update corporate profile (Admin)' })
  async updateProfile(@Body() dto: UpdateCompanyProfileDto, @CurrentUser('userId') userId: string) {
    const data = await this.companyService.updateProfile(dto, userId);
    return buildSuccessResponse(data, 'Company profile updated successfully');
  }

  @Post('admin/company/locations')
  @ApiBearerAuth('access-token')
  @RequirePermissions('company.update')
  @ApiOperation({ summary: 'Add an office or training center location (Admin)' })
  async createLocation(@Body() dto: UpsertLocationDto, @CurrentUser('userId') userId: string) {
    const data = await this.companyService.createLocation(dto, userId);
    return buildSuccessResponse(data, 'Location added successfully');
  }

  @Patch('admin/company/locations/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('company.update')
  @ApiOperation({ summary: 'Update an office location (Admin)' })
  async updateLocation(
    @Param('id') id: string,
    @Body() dto: UpdateLocationDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.companyService.updateLocation(id, dto, userId);
    return buildSuccessResponse(data, 'Location updated successfully');
  }
}
