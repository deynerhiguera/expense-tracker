import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { Public } from './auth/decorators/public.decorator';

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Public()
  @Get()
  async check() {
    const dbState = this.connection.readyState;
    const states: Record<number, string> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    const db = dbState === 1 ? 'up' : 'down';
    let ping: 'ok' | 'fail' = 'ok';
    try {
      if (dbState === 1 && this.connection.db) {
        await this.connection.db.admin().ping();
      } else {
        ping = 'fail';
      }
    } catch {
      ping = 'fail';
    }
    return {
      status: db === 'up' && ping === 'ok' ? 'ok' : 'degraded',
      db,
      mongoState: states[dbState] ?? 'unknown',
      ping,
      timestamp: new Date().toISOString(),
    };
  }
}
