import {
  Table,
  Column,
  Model,
  PrimaryKey,
  DataType,
  Default,
  ForeignKey,
  BelongsTo,
  HasMany,
} from 'sequelize-typescript';
import { User } from '../../users/model/user.model';
import { GroupMembership } from './group-membership.model';

@Table({
  tableName: 'groups',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class Group extends Model<Group> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column({
    type: DataType.STRING(40),
    allowNull: false,
  })
  declare name: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    field: 'owner_user_id',
    allowNull: false,
  })
  declare ownerUserId: string;

  @BelongsTo(() => User)
  declare owner: User;

  @Column({
    type: DataType.STRING(255),
    field: 'invite_code_hash',
    allowNull: false,
    unique: true,
  })
  declare inviteCodeHash: string;

  @Column({
    type: DataType.DATE,
    field: 'invite_code_rotated_at',
    allowNull: true,
  })
  declare inviteCodeRotatedAt?: Date;

  @HasMany(() => GroupMembership)
  declare memberships: GroupMembership[];
}
