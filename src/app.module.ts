import { Module, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { InjectConnection } from '@nestjs/sequelize';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { CommonModule } from './modules/common/common.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { GroupsModule } from './modules/groups/groups.module';
import { ChallengesModule } from './modules/challenges/challenges.module';
import { PostsModule } from './modules/posts/posts.module';
import { R2Module } from './modules/r2/r2.module';
import { StorageModule } from './modules/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl =
          configService.get<string>('DATABASE_URL_POOLED') ||
          configService.get<string>('DATABASE_URL');

        const isSync = configService.get<string>('DB_SYNCHRONIZE') === 'true';

        if (databaseUrl) {
          return {
            dialect: 'postgres',
            uri: databaseUrl,
            dialectOptions: {
              ssl: {
                require: true,
                rejectUnauthorized: false,
              },
            },
            autoLoadModels: true,
            synchronize: isSync,
            logging: false,
          };
        }

        return {
          dialect: 'postgres',
          host: configService.get<string>('DB_HOST', 'localhost'),
          port: Number(configService.get<string>('DB_PORT', '5432')),
          username: configService.get<string>('DB_USERNAME', 'postgres'),
          password: configService.get<string>('DB_PASSWORD', 'postgres'),
          database: configService.get<string>('DB_DATABASE', 'neondb'),
          dialectOptions: {
            ssl: {
              require: true,
              rejectUnauthorized: false,
            },
          },
          autoLoadModels: true,
          synchronize: isSync,
          logging: false,
        };
      },
    }),

    CommonModule,
    UsersModule,
    AuthModule,
    GroupsModule,
    ChallengesModule,
    PostsModule,
    R2Module,
    StorageModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements OnApplicationBootstrap {
  constructor(
    @InjectConnection()
    private readonly sequelize: Sequelize,
  ) {}

  async onApplicationBootstrap() {
    try {
      await this.sequelize.authenticate();
      console.log('Database connection verified successfully.');
    } catch (err) {
      console.warn('Database connection warning:', err.message);
    }
  }
}
