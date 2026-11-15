import {
  Table,
  Column,
  Model,
  PrimaryKey,
  DataType,
  Default,
} from 'sequelize-typescript';

@Table({
  tableName: 'idempotency_keys',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class IdempotencyKey extends Model<IdempotencyKey> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column({
    type: DataType.UUID,
    field: 'user_id',
    allowNull: false,
  })
  declare userId: string;

  @Column({
    type: DataType.STRING(64),
    allowNull: false,
  })
  declare scope: string;

  @Column({
    type: DataType.STRING(128),
    field: 'idem_key',
    allowNull: false,
  })
  declare idemKey: string;

  @Column({
    type: DataType.STRING(255),
    field: 'request_hash',
    allowNull: false,
  })
  declare requestHash: string;

  @Column({
    type: DataType.STRING(128),
    field: 'resource_id',
    allowNull: true,
  })
  declare resourceId?: string;

  @Column({
    type: DataType.TEXT,
    field: 'response_data',
    allowNull: true,
  })
  declare responseData?: string;

  @Column({
    type: DataType.DATE,
    field: 'expires_at',
    allowNull: true,
  })
  declare expiresAt?: Date;
}
