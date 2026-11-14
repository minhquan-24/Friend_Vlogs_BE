import { Global, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { JwtService } from './jwt.service';
import { PasswordService } from './password.service';
import { AuthGuard } from './auth.guard';
import { IdempotencyKey } from './model/idempotency-key.model';

@Global()
@Module({
  imports: [SequelizeModule.forFeature([IdempotencyKey])],
  providers: [JwtService, PasswordService, AuthGuard],
  exports: [JwtService, PasswordService, AuthGuard, SequelizeModule],
})
export class CommonModule {}
