import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const origins = (process.env.ADMIN_ALLOWED_ORIGINS ?? 'http://localhost:3001')
    .split(',')
    .map((s) => s.trim());

  app.enableCors({ origin: origins, credentials: true });
  app.setGlobalPrefix('v1');

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
}

void bootstrap();
