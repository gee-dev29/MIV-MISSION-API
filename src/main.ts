import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useStaticAssets(
    join(process.cwd(), process.env.UPLOADS_DIR ?? 'uploads'),
    {
      prefix: '/uploads/',
    },
  );

  app.enableCors();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('MIV Mission API')
    .setDescription(
      'API for Men Of Issachar Vision (M.I.V.) mission program: mission fields, missionaries, mission field needs, and donations.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`MIV Mission API running on http://localhost:${port}`);

  console.log(`Swagger docs available at http://localhost:${port}/api/docs`);
}
void bootstrap();
