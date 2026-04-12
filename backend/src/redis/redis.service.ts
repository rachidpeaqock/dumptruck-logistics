import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    this.client = new Redis({
      host: this.config.get('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get('REDIS_PASSWORD'),
    });
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async publish(channel: string, message: string): Promise<void> {
    await this.client.publish(channel, message);
  }

  // Store driver location with TTL of 30s for freshness
  async setDriverLocation(driverId: string, lat: number, lng: number): Promise<void> {
    await this.set(
      `driver:location:${driverId}`,
      JSON.stringify({ lat, lng, ts: Date.now() }),
      30,
    );
  }

  async getDriverLocation(driverId: string): Promise<{ lat: number; lng: number; ts: number } | null> {
    const raw = await this.get(`driver:location:${driverId}`);
    return raw ? JSON.parse(raw) : null;
  }

  // Online driver set
  async setDriverOnline(driverId: string): Promise<void> {
    await this.client.sadd('drivers:online', driverId);
    await this.client.expire('drivers:online', 3600);
  }

  async setDriverOffline(driverId: string): Promise<void> {
    await this.client.srem('drivers:online', driverId);
  }

  async getOnlineDrivers(): Promise<string[]> {
    return this.client.smembers('drivers:online');
  }
}
