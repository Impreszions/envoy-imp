// NestJS application entry point.
// Uses Fastify as the HTTP adapter (faster than the default Express).

import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  // Allow the local frontend dev server to call the API
  app.enableCors({
    origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3001'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // All routes are prefixed with /api
  app.setGlobalPrefix('api');

  await app.listen(3000, '0.0.0.0');
  console.log('ENVOY API running at http://localhost:3000/api');
}

bootstrap();
