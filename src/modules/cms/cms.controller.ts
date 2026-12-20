import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { CmsService } from './cms.service';
import { CreatePageDto, UpdatePageDto, UpsertSeoDto } from './dto/cms.dto';

@ApiTags('CMS')
@Controller({ version: '1' })
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Public()
  @Get('cms/pages/:slug')
  @ApiOperation({ summary: 'Get published CMS page by slug' })
  async getPublicPage(@Param('slug') slug: string) {
    const data = await this.cmsService.getPublicPageBySlug(slug);
    return buildSuccessResponse(data, 'Page fetched successfully');
  }

  @Public()
  @Get('cms/seo')
  @ApiOperation({ summary: 'Get SEO metadata for a public route path' })
  async getPublicSeo(@Query('path') path = '/') {
    const data = await this.cmsService.getSeoForRoute(path);
    return buildSuccessResponse(data, 'SEO metadata fetched successfully');
  }

  @Get('admin/pages')
  @ApiBearerAuth('access-token')
  @RequirePermissions('cms.read')
  @ApiOperation({ summary: 'List all CMS pages (Admin)' })
  async listAdminPages() {
    const data = await this.cmsService.listAdminPages();
    return buildSuccessResponse(data, 'CMS pages fetched successfully');
  }

  @Post('admin/pages')
  @ApiBearerAuth('access-token')
  @RequirePermissions('cms.update')
  @ApiOperation({ summary: 'Create a CMS page (Admin)' })
  async createPage(@Body() dto: CreatePageDto, @CurrentUser('userId') userId: string) {
    const data = await this.cmsService.createPage(dto, userId);
    return buildSuccessResponse(data, 'CMS page created successfully');
  }

  @Patch('admin/pages/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('cms.update')
  @ApiOperation({ summary: 'Update a CMS page (Admin)' })
  async updatePage(
    @Param('id') id: string,
    @Body() dto: UpdatePageDto,
    @CurrentUser('userId') userId: string,
  ) {
    const data = await this.cmsService.updatePage(id, dto, userId);
    return buildSuccessResponse(data, 'CMS page updated successfully');
  }

  @Get('admin/seo')
  @ApiBearerAuth('access-token')
  @RequirePermissions('cms.read')
  @ApiOperation({ summary: 'List all SEO metadata entries (Admin)' })
  async listAdminSeo() {
    const data = await this.cmsService.listAdminSeo();
    return buildSuccessResponse(data, 'SEO entries fetched successfully');
  }

  @Put('admin/seo')
  @ApiBearerAuth('access-token')
  @RequirePermissions('cms.update')
  @ApiOperation({ summary: 'Create or update SEO metadata for a route (Admin)' })
  async upsertSeo(@Body() dto: UpsertSeoDto, @CurrentUser('userId') userId: string) {
    const data = await this.cmsService.upsertSeo(dto, userId);
    return buildSuccessResponse(data, 'SEO metadata saved successfully');
  }
}
