import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { HealthCheckResult, HealthCheckService, MongooseHealthIndicator } from '@nestjs/terminus';
import { Connection } from 'mongoose';

export interface LivenessStatus {
  status: 'ok';
  service: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    status: 'connected' | 'connecting' | 'disconnected' | 'disconnecting';
    name: string;
  };
}

@Injectable()
export class HealthService {
  constructor(
    private readonly healthCheckService: HealthCheckService,
    private readonly mongooseHealth: MongooseHealthIndicator,
    private readonly configService: ConfigService,
    @InjectConnection() private readonly mongoConnection: Connection,
  ) {}

  getLiveness(): LivenessStatus {
    const stateMap: Record<number, LivenessStatus['database']['status']> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    return {
      status: 'ok',
      service: this.configService.get<string>('app.appName', 'Malla NDT API'),
      environment: this.configService.get<string>('app.nodeEnv', 'development'),
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: stateMap[this.mongoConnection.readyState] ?? 'disconnected',
        name: this.mongoConnection.name || 'malla_ndt_production',
      },
    };
  }

  checkReadiness(): Promise<HealthCheckResult> {
    return this.healthCheckService.check([
      () => this.mongooseHealth.pingCheck('mongodb', { timeout: 3000 }),
    ]);
  }
}
