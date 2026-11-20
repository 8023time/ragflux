import { config as loadEnv } from 'dotenv';

loadEnv({ path: process.env.NODE_ENV === 'production' ? '.env.prod' : '.env.dev', quiet: true });
import { definePrismaConfig } from '@prisma/cli-engine';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';

const username = encodeURIComponent(process.env.DB_USER ?? '');
const password = encodeURIComponent(process.env.DB_PASSWORD ?? '');
const host = process.env.DB_HOST || 'localhost';
const port = process.env.DB_PORT || '5432';
const database = encodeURIComponent(process.env.DB_DATABASE ?? '');

export default definePrismaConfig({
  orm: ormConfig({
    contract: './libs/shared/src/database/prisma/contract.prisma',
    db: {
      connection: `postgresql://${username}:${password}@${host}:${port}/${database}`,
    },
  }),
});
