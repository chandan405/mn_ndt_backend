import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getConnectionToken } from '@nestjs/mongoose';
import { HealthCheckService, MongooseHealthIndicator } from '@nestjs/terminus';
import { Test, TestingModule } from '@nestjs/testing';
import { App } from 'supertest/types';
import * as request from 'supertest';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { TransformResponseInterceptor } from '../src/common/interceptors/transform-response.interceptor';
import { HealthController } from '../src/health/health.controller';
import { HealthService } from '../src/health/health.service';

interface HealthBody {
  success: boolean;
  data: {
    status: string;
    database?: { name: string };
  };
}

describe('Health & API Contract (Integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        {
          provide: HealthCheckService,
          useValue: {
            check: jest.fn().mockResolvedValue({
              status: 'ok',
              info: { mongodb: { status: 'up' } },
              error: {},
              details: { mongodb: { status: 'up' } },
            }),
          },
        },
        {
          provide: MongooseHealthIndicator,
          useValue: { pingCheck: jest.fn().mockResolvedValue({ mongodb: { status: 'up' } }) },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn((_k: string, def: unknown) => def) },
        },
        {
          provide: getConnectionToken(),
          useValue: { readyState: 1, name: 'malla_ndt_production' },
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformResponseInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns standard success envelope', async () => {
    const server = app.getHttpServer() as App;
    const res = await request(server).get('/api/v1/health').expect(200);
    const body = res.body as HealthBody;
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
    expect(body.data.database?.name).toBe('malla_ndt_production');
  });

  it('GET /api/v1/health/ready returns Terminus readiness envelope', async () => {
    const server = app.getHttpServer() as App;
    const res = await request(server).get('/api/v1/health/ready').expect(200);
    const body = res.body as HealthBody;
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
  });
});
