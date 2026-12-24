import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { dump } from 'js-yaml';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { applyApiOperationIds } from '../src/common/openapi/operation-id';

// Build the OpenAPI document from the Nest route metadata WITHOUT connecting
// to Postgres. Swagger only needs the entity/DTO metadata that TypeORM collects
// while building its data source, not an actual database connection, so the
// socket- opening initialize() step is replaced with a no-op.
DataSource.prototype.initialize = function patchedInitialize(this: DataSource) {
  return Promise.resolve(this);
};

async function generate(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });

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

  const specPath = join(process.cwd(), 'openapi.yaml');
  writeFileSync(specPath, dump(document, { lineWidth: -1 }));

  const pathCount = Object.keys(document.paths ?? {}).length;
  console.log(`Wrote ${specPath} (${pathCount} paths)`);

  await app.close();
}

void generate();
