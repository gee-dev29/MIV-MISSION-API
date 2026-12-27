import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NextFunction, Request, Response } from 'express';
import { existsSync, writeFileSync } from 'fs';
import { join } from 'path';
import { dump } from 'js-yaml';
import { AppModule } from './app.module';
import { applyApiOperationIds } from './common/openapi/operation-id';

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

  const uploadsPath = join(process.cwd(), process.env.UPLOADS_DIR ?? 'uploads');
  if (existsSync(uploadsPath)) {
    app.useStaticAssets(uploadsPath, {
      prefix: '/uploads/',
    });
  }

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.headers['access-control-request-private-network'] === 'true') {
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
    }
    next();
  });

  app.enableCors({
    origin: true,
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('MIV Mission API')
    .setDescription(
      'API for Men Of Issachar Vision (M.I.V.) mission program: mission fields, missionaries, mission field needs, and donations.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = applyApiOperationIds(
    SwaggerModule.createDocument(app, swaggerConfig),
  );
  SwaggerModule.setup('api/docs', app, document);

  if (process.env.NODE_ENV !== 'production') {
    // Keep a generated OpenAPI spec on disk so it never goes stale.
    const specPath = join(process.cwd(), 'openapi.yaml');
    writeFileSync(specPath, dump(document, { lineWidth: -1 }));
  }

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`MIV Mission API running on http://localhost:${port}`);

  console.log(`Swagger docs available at http://localhost:${port}/api/docs`);
}
void bootstrap();
