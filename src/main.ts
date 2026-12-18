import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create<NestNodeApplication>(AppModule, new NodeAdapter());
  const config = app.get(ConfigService);

  app.use(cookieParser());

  app.enableShutdownHooks();

  app.enableCors({
    origin: config.get('FRONTEND_URL'),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
    }),
  );

  if (config.getOrThrow('NODE_ENV') === 'development') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Paradise Hotel API')
      .setDescription('API documentation for the hotel reservation system')
      .addBearerAuth()
      .addCookieAuth('refresh_token')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);

    SwaggerModule.setup('docs', app, document, { swaggerOptions: { docExpansion: 'none' } });
  }

  await app.listen(Number(config.getOrThrow('PORT')));
}
await bootstrap();
