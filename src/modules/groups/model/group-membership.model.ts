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
import { Group } from './group.model';
import { User } from '../../users/model/user.model';

@Table({
  tableName: 'group_memberships',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class GroupMembership extends Model<GroupMembership> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => Group)
  @Column({
    type: DataType.UUID,
    field: 'group_id',
    allowNull: false,
  })
  declare groupId: string;

  @BelongsTo(() => Group)
  declare group: Group;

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
    type: DataType.STRING(16),
    allowNull: false,
    defaultValue: 'MEMBER',
  })
  declare role: 'OWNER' | 'MEMBER';

  @Default(DataType.NOW)
  @Column({
    type: DataType.DATE,
    field: 'joined_at',
    allowNull: false,
  })
  declare joinedAt: Date;
}
