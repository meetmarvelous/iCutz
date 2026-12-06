import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis | null = null;
  private memoryVersionCache = new Map<string, number>();

  constructor() {
    if (process.env.REDIS_URL && !process.env.SKIP_REDIS_CONNECT) {
      this.client = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
      });
    }
  }

  async setUserTokenVersion(userId: string, tokenVersion: number): Promise<void> {
    this.memoryVersionCache.set(userId, tokenVersion);
    if (this.client) {
      await this.client.set(`auth:token_ver:${userId}`, String(tokenVersion));
    }
  }

  async getUserTokenVersion(userId: string): Promise<number | null> {
    if (this.client) {
      const val = await this.client.get(`auth:token_ver:${userId}`);
      if (val !== null) return Number(val);
    }
    return this.memoryVersionCache.get(userId) ?? null;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.quit();
    }
  }
}
