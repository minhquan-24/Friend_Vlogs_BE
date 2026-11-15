import {
  Table,
  Column,
  Model,
  PrimaryKey,
  DataType,
  Default,
} from 'sequelize-typescript';

@Table({
  tableName: 'upload_intents',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class UploadIntent extends Model<UploadIntent> {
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
    type: DataType.UUID,
    field: 'group_id',
    allowNull: false,
  })
  declare groupId: string;

  @Column({
    type: DataType.UUID,
    field: 'challenge_id',
    allowNull: false,
  })
  declare challengeId: string;

  @Column({
    type: DataType.STRING(255),
    field: 'object_key',
    allowNull: false,
  })
  declare objectKey: string;

  @Column({
    type: DataType.STRING(1024),
    field: 'image_url',
    allowNull: true,
  })
  declare imageUrl?: string;

  @Default('PENDING')
  @Column({
    type: DataType.STRING(32),
    allowNull: false,
  })
  declare status: 'PENDING' | 'CONSUMED' | 'FAILED' | 'CLEANED';

  @Column({
    type: DataType.DATE,
    field: 'expires_at',
    allowNull: false,
  })
  declare expiresAt: Date;
}
