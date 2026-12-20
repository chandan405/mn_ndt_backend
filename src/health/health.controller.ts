import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckResult } from '@nestjs/terminus';
import { Public } from '../common/decorators/public.decorator';
import { HealthService, LivenessStatus } from './health.service';

@ApiTags('Health')
@Public()
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Service liveness and database connection status' })
  @ApiResponse({ status: 200, description: 'Service is running' })
  getLiveness(): LivenessStatus {
    return this.healthService.getLiveness();
  }

  @Get('ready')
  @HealthCheck()
  @ApiOperation({ summary: 'Service readiness probe (verifies MongoDB connectivity)' })
  @ApiResponse({ status: 200, description: 'Service and MongoDB are ready' })
  @ApiResponse({ status: 503, description: 'MongoDB is unavailable' })
  checkReadiness(): Promise<HealthCheckResult> {
    return this.healthService.checkReadiness();
  }
}
