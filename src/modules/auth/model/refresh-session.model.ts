import {
  Table,
  Column,
  Model,
  PrimaryKey,
  DataType,
  Default,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { User } from '../../users/model/user.model';

@Table({
  tableName: 'refresh_sessions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class RefreshSession extends Model<RefreshSession> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    field: 'user_id',
    allowNull: false,
  })
  declare userId: string;

  @BelongsTo(() => User)
  declare user: User;

  @Column({
    type: DataType.STRING(255),
    field: 'token_hash',
    allowNull: false,
    unique: true,
  })
  declare tokenHash: string;

  @Default(DataType.UUIDV4)
  @Column({
    type: DataType.UUID,
    field: 'family_id',
    allowNull: false,
  })
  declare familyId: string;

  @Column({
    type: DataType.UUID,
    field: 'replaced_by_id',
    allowNull: true,
  })
  declare replacedById?: string;

  @Default(false)
  @Column({
    type: DataType.BOOLEAN,
    field: 'is_revoked',
    allowNull: false,
  })
  declare isRevoked: boolean;

  @Column({
    type: DataType.DATE,
    field: 'expires_at',
    allowNull: false,
  })
  declare expiresAt: Date;
}
