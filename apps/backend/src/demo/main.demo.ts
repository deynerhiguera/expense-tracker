/* eslint-disable @typescript-eslint/no-require-imports, no-console */
// Demo-mode entrypoint. Started by `npm run dev:demo` (scripts/demo.mjs).
//
// Isolation guarantees:
//  - Real connection settings are wiped from the environment before the app
//    module is loaded, and AppModule skips the .env file when DEMO_MODE=true.
//  - The database is an in-memory MongoDB bound to 127.0.0.1; it is
//    discarded when the process exits.
//  - Before seeding we assert the live Mongoose connection points at that
//    in-memory server, and abort otherwise.
import { randomBytes } from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { loadDemoConfig } from './demo-config';
import {
  DEMO_CATEGORIES,
  buildDebt,
  buildExpenses,
  buildIncome,
} from './demo-data';

const REAL_ENV_KEYS = [
  'MONGODB_URI',
  'ADMIN_EMAIL',
  'ADMIN_PASSWORD',
  'JWT_SECRET',
  'JWT_EXPIRATION',
  'FRONTEND_URL',
];

async function bootstrap() {
  const configPath = process.env.DEMO_CONFIG_PATH;
  if (!configPath) throw new Error('DEMO_CONFIG_PATH is not set');
  const config = loadDemoConfig(configPath);

  // 1. Scrub anything that could point at the real database or user.
  for (const key of REAL_ENV_KEYS) delete process.env[key];
  process.env.DEMO_MODE = 'true';

  // 2. Start the throwaway database.
  const mongo = await MongoMemoryServer.create({
    instance: { ip: '127.0.0.1' },
  });
  const uri = mongo.getUri('expensive-tracker-demo');
  const { hostname, port: mongoPort } = new URL(uri);
  if (hostname !== '127.0.0.1') {
    throw new Error(`Refusing to start: unexpected demo DB host ${hostname}`);
  }
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET = randomBytes(32).toString('hex'); // new per run
  process.env.JWT_EXPIRATION = '24h';

  // 3. Load the app only now, so the module reads the demo env above.
  const { AppModule } =
    require('../app.module') as typeof import('../app.module');
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });

  const connection = app.get<Connection>(getConnectionToken());
  await connection.asPromise();
  if (
    connection.host !== '127.0.0.1' ||
    String(connection.port) !== mongoPort ||
    connection.name !== 'expensive-tracker-demo'
  ) {
    await app.close();
    await mongo.stop();
    throw new Error(
      `Refusing to seed: connected to ${connection.host}:${connection.port}/${connection.name}, not the in-memory demo DB`,
    );
  }

  app.enableCors({
    origin: [`http://localhost:${config.ports.frontend}`],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.init();

  // 4. Seed fake data.
  const model = (name: string) => app.get<Model<any>>(getModelToken(name));
  const today = new Date();
  const user = await model('User').create({
    email: config.profile.email,
    passwordHash: await bcrypt.hash(config.login.password, 10),
    role: 'admin',
  });
  const userId = user._id.toString();
  const withUser = <T extends object>(rows: T[]) =>
    rows.map((r) => ({ ...r, userId }));

  const debts = config.debts.map((d) => buildDebt(d, today));
  const expenses = buildExpenses(config, debts, today);
  const income = buildIncome(config, today);
  await model('Category').insertMany(withUser(DEMO_CATEGORIES));
  await model('Expense').insertMany(withUser(expenses));
  await model('Income').insertMany(withUser(income));
  await model('Debt').insertMany(withUser(debts));

  await app.listen(config.ports.backend, '127.0.0.1');
  console.log(
    `[demo] API on http://localhost:${config.ports.backend} · in-memory DB 127.0.0.1:${mongoPort} · ` +
      `${expenses.length} expenses, ${income.length} income, ${debts.length} debts`,
  );

  const shutdown = async () => {
    await app.close();
    await mongo.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[demo] failed to start:', err);
  process.exit(1);
});
