import {
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Model } from 'mongoose';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { buildSuccessResponse } from '../../common/utils/response.util';
import { TeamCategory, TeamMember, TeamMemberDocument } from '../../database/schemas';
import { UpdateTeamMemberDto, UpsertTeamMemberDto } from './dto/team.dto';

@Injectable()
export class TeamService {
  constructor(
    @InjectModel(TeamMember.name) private readonly teamModel: Model<TeamMemberDocument>,
  ) {}

  findPublic(category?: TeamCategory) {
    const filter: Record<string, unknown> = { isPublished: true, isDeleted: false };
    if (category) filter['category'] = category;
    return this.teamModel.find(filter).sort({ displayOrder: 1, fullName: 1 }).lean();
  }

  findAdminAll() {
    return this.teamModel.find({ isDeleted: false }).sort({ displayOrder: 1, fullName: 1 }).lean();
  }

  create(dto: UpsertTeamMemberDto) {
    return this.teamModel.create(dto);
  }

  async update(id: string, dto: Partial<UpsertTeamMemberDto>) {
    const updated = await this.teamModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, { $set: dto }, { new: true })
      .lean();
    if (!updated) throw new NotFoundException('Team member not found');
    return updated;
  }

  async remove(id: string) {
    const res = await this.teamModel.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, deletedAt: new Date(), isPublished: false } },
    );
    if (res.matchedCount === 0) throw new NotFoundException('Team member not found');
  }
}

@ApiTags('Team')
@Controller({ version: '1' })
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  @Public()
  @Get('team')
  @ApiOperation({ summary: 'Get published leadership and engineering team members' })
  async findPublic(@Query('category') category?: TeamCategory) {
    const data = await this.teamService.findPublic(category);
    return buildSuccessResponse(data, 'Team members fetched successfully');
  }

  @Get('admin/team')
  @ApiBearerAuth('access-token')
  @RequirePermissions('team.manage')
  @ApiOperation({ summary: 'List all team members (Admin)' })
  async findAdmin() {
    const data = await this.teamService.findAdminAll();
    return buildSuccessResponse(data, 'Admin team list fetched successfully');
  }

  @Post('admin/team')
  @ApiBearerAuth('access-token')
  @RequirePermissions('team.manage')
  @ApiOperation({ summary: 'Add team member (Admin)' })
  async create(@Body() dto: UpsertTeamMemberDto) {
    const data = await this.teamService.create(dto);
    return buildSuccessResponse(data, 'Team member added successfully');
  }

  @Patch('admin/team/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('team.manage')
  @ApiOperation({ summary: 'Update team member (Admin)' })
  async update(@Param('id') id: string, @Body() dto: UpdateTeamMemberDto) {
    const data = await this.teamService.update(id, dto);
    return buildSuccessResponse(data, 'Team member updated successfully');
  }

  @Delete('admin/team/:id')
  @ApiBearerAuth('access-token')
  @RequirePermissions('team.manage')
  @ApiOperation({ summary: 'Soft-delete team member (Admin)' })
  async remove(@Param('id') id: string) {
    await this.teamService.remove(id);
    return buildSuccessResponse(null, 'Team member removed successfully');
  }
}
