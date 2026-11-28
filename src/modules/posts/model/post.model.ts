import {
  Table,
  Column,
  Model,
  PrimaryKey,
  DataType,
  Default,
  ForeignKey,
  BelongsTo,
  HasOne,
  HasMany,
} from 'sequelize-typescript';
import { Group } from '../../groups/model/group.model';
import { User } from '../../users/model/user.model';
import { DailyChallenge } from '../../challenges/model/daily-challenge.model';
import { PostImage } from './post-image.model';
import { PostReaction } from './post-reaction.model';

@Table({
  tableName: 'posts',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class Post extends Model<Post> {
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
    field: 'author_id',
    allowNull: false,
  })
  declare authorId: string;

  @BelongsTo(() => User)
  declare author: User;

  @ForeignKey(() => DailyChallenge)
  @Column({
    type: DataType.UUID,
    field: 'challenge_id',
    allowNull: false,
  })
  declare challengeId: string;

  @BelongsTo(() => DailyChallenge)
  declare challenge: DailyChallenge;

  @Column({
    type: DataType.STRING(160),
    allowNull: true,
  })
  declare caption?: string;

  @HasOne(() => PostImage)
  declare image: PostImage;

  @HasMany(() => PostReaction)
  declare reactions: PostReaction[];

  @Column({
    type: DataType.DATE,
    field: 'created_at',
  })
  declare createdAt: Date;

  @Column({
    type: DataType.DATE,
    field: 'updated_at',
  })
  declare updatedAt: Date;
}
