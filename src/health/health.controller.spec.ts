import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { HealthCheckService, MongooseHealthIndicator } from '@nestjs/terminus';
import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthCheckService: { check: jest.Mock };
  let mongooseHealth: { pingCheck: jest.Mock };

  beforeEach(async () => {
    healthCheckService = {
      check: jest.fn(async (indicators: Array<() => Promise<unknown>>) => {
        for (const fn of indicators) {
          await fn();
        }
        return {
          status: 'ok',
          info: { mongodb: { status: 'up' } },
          error: {},
          details: { mongodb: { status: 'up' } },
        };
      }),
    };
    mongooseHealth = {
      pingCheck: jest.fn().mockResolvedValue({ mongodb: { status: 'up' } }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        { provide: HealthCheckService, useValue: healthCheckService },
        { provide: MongooseHealthIndicator, useValue: mongooseHealth },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((_key: string, defaultValue: string) => defaultValue),
          },
        },
        {
          provide: getConnectionToken(),
          useValue: {
            readyState: 1,
            name: 'malla_ndt_production',
          },
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should return liveness status with connected database', () => {
    const result = controller.getLiveness();

    expect(result.status).toBe('ok');
    expect(result.database.status).toBe('connected');
    expect(result.database.name).toBe('malla_ndt_production');
    expect(typeof result.uptimeSeconds).toBe('number');
  });

  it('should check MongoDB readiness via Terminus', async () => {
    const result = await controller.checkReadiness();

    expect(healthCheckService.check).toHaveBeenCalledTimes(1);
    expect(mongooseHealth.pingCheck).toHaveBeenCalledWith('mongodb', { timeout: 3000 });
    expect(result.status).toBe('ok');
  });
});
