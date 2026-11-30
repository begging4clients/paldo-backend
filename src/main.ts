import { writeFileSync } from 'fs';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1); // Render sits in front: use the real client IP
  configureApp(app);

  const origins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });

  const swagger = new DocumentBuilder()
    .setTitle('PALDO Digital Banking API')
    .setDescription('Backend for the PALDO ITE 18 project')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swagger);
  // saved for Postman and the documentation
  if (process.env.NODE_ENV === 'development') {
    writeFileSync('./docs/openapi.json', JSON.stringify(document, null, 2));
  }
  SwaggerModule.setup('docs', app, document);

  await app.listen(Number(process.env.PORT) || 8000, '0.0.0.0');
}
void bootstrap();
