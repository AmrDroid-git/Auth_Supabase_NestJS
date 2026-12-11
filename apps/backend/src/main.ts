import 'dotenv/config';
import './load-env';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { Logger } from 'nestjs-pino';
import { CustomErrorResponse } from '@lib/customResponse/customErrorResponse';
import * as express from 'express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  //pino logger
  app.useLogger(app.get(Logger));
  //custom error response
  app.useGlobalFilters(new CustomErrorResponse());

  // Serve local fallback uploads when SUPABASE_SERVICE_ROLE_KEY is not configured
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));

  //cors
  app.enableCors({
    origin: [process.env.FRONTEND_URL ?? 'http://localhost:3000'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 4000);
}

bootstrap();
