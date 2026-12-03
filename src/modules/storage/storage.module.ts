import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { StoredFile } from './model/stored-file.model';
import { StorageService } from './storage.service';
import { StorageController } from './storage.controller';

@Module({
  imports: [SequelizeModule.forFeature([StoredFile])],
  controllers: [StorageController],
  providers: [StorageService],
  exports: [StorageService, SequelizeModule],
})
export class StorageModule {}
