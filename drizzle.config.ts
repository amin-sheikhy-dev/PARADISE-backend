import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

config();

const requiredEnv = ['HOST_DB', 'PORT_DB', 'USERNAME_DB', 'PASSWORD_DB', 'DATABASE_DB'] as const;

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

const connectionString = new URL(
  `postgresql://${encodeURIComponent(process.env.USERNAME_DB!)}:${encodeURIComponent(process.env.PASSWORD_DB!)}@${process.env.HOST_DB}:${process.env.PORT_DB}/${process.env.DATABASE_DB}?sslmode=require`,
).toString();

export default defineConfig({
  schema: './src/database/schema/*.schema.ts',

  out: './drizzle',

  dialect: 'postgresql',

  dbCredentials: { url: connectionString },
});
