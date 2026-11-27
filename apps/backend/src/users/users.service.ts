import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async onModuleInit() {
    await this.ensureAdmin();
  }

  private async ensureAdmin() {
    // Demo mode seeds its own user (see src/demo).
    if (process.env.DEMO_MODE === 'true') return;

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      this.logger.warn(
        'ADMIN_EMAIL / ADMIN_PASSWORD not set — admin bootstrap skipped.',
      );
      return;
    }

    const normalized = email.toLowerCase().trim();
    const existing = await this.userModel.findOne({ email: normalized }).lean();

    if (existing) {
      this.logger.log(`Admin user already exists: ${normalized}`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await this.userModel.create({
      email: normalized,
      passwordHash,
      role: 'admin',
    });
    this.logger.log(`Admin user created: ${normalized}`);
  }

  findByEmail(email: string) {
    return this.userModel.findOne({ email: email.toLowerCase().trim() });
  }

  findById(id: string) {
    return this.userModel.findById(id);
  }
}
