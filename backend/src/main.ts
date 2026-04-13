import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions } from 'socket.io';
import { AppModule } from './app.module';

/** Custom adapter so the Socket.io endpoint path is configurable via WS_PATH env var.
 *  Production (mafiacloud.com/dump-truck-app): WS_PATH=/dump-truck-ws/socket.io
 *  Local dev: defaults to /socket.io (Socket.io standard)
 */
class CustomIoAdapter extends IoAdapter {
  createIOServer(port: number, options?: ServerOptions): any {
    return super.createIOServer(port, {
      ...options,
      path: process.env.WS_PATH || '/socket.io',
      cors: {
        origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:4200'],
        credentials: true,
      },
    });
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:4200'],
    credentials: true,
  });

  app.useWebSocketAdapter(new CustomIoAdapter(app));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix('api');

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`DumpTruck Logistics API running on port ${port}`);
}
bootstrap();
