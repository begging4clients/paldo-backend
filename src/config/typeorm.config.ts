import { DataSourceOptions } from 'typeorm';

export const typeOrmOptions = (): DataSourceOptions => ({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
  synchronize: false, // NEVER true: schema changes go through migrations
  logging:
    process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});
