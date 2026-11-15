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
import { Post } from './post.model';
import { User } from '../../users/model/user.model';

@Table({
  tableName: 'post_reactions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class PostReaction extends Model<PostReaction> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => Post)
  @Column({
    type: DataType.UUID,
    field: 'post_id',
    allowNull: false,
  })
  declare postId: string;

  @BelongsTo(() => Post)
  declare post: Post;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    field: 'user_id',
    allowNull: false,
  })
  declare userId: string;

  @BelongsTo(() => User)
  declare user: User;

  @Default('HEART')
  @Column({
    type: DataType.STRING(16),
    field: 'reaction_type',
    allowNull: false,
  })
  declare reactionType: string;
}
