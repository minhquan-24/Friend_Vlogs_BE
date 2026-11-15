import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './model/user.model';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.userModel.findByPk(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userModel.findOne({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async create(data: {
    email: string;
    passwordHash: string;
    displayName: string;
  }): Promise<User> {
    return this.userModel.create<User>({
      email: data.email.toLowerCase().trim(),
      passwordHash: data.passwordHash,
      displayName: data.displayName.trim(),
    } as any);
  }

  async updateDisplayName(userId: string, displayName: string): Promise<User> {
    const trimmed = displayName?.trim();
    if (!trimmed || trimmed.length < 1 || trimmed.length > 40) {
      throw new BadRequestException('Display name must be between 1 and 40 characters');
    }

    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.displayName = trimmed;
    await user.save();
    return user;
  }
}
