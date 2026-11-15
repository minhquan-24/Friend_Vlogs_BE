import {
  Table,
  Column,
  Model,
  PrimaryKey,
  DataType,
  Default,
} from 'sequelize-typescript';

@Table({
  tableName: 'daily_challenges',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class DailyChallenge extends Model<DailyChallenge> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column({
    type: DataType.STRING(10), // YYYY-MM-DD
    field: 'challenge_date',
    allowNull: false,
  })
  declare challengeDate: string;

  @Column({
    type: DataType.INTEGER,
    field: 'display_order',
    allowNull: false,
    defaultValue: 1,
  })
  declare displayOrder: number;

  @Column({
    type: DataType.STRING(200),
    allowNull: false,
  })
  declare prompt: string;
}
