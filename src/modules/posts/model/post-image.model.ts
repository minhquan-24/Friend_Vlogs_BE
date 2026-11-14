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
  tableName: 'post_images',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class PostImage extends Model<PostImage> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @ForeignKey(() => Post)
  @Column({
    type: DataType.UUID,
    field: 'post_id',
    allowNull: false,
    unique: true,
  })
  declare postId: string;

  @BelongsTo(() => Post)
  declare post: Post;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    field: 'uploader_id',
    allowNull: false,
  })
  declare uploaderId: string;

  @BelongsTo(() => User)
  declare uploader: User;

  @Column({
    type: DataType.STRING(255),
    field: 'object_key',
    allowNull: false,
    unique: true,
  })
  declare objectKey: string;

  @Column({
    type: DataType.STRING(1024),
    field: 'image_url',
    allowNull: false,
  })
  declare imageUrl: string;

  @Default('image/jpeg')
  @Column({
    type: DataType.STRING(64),
    field: 'mime_type',
    allowNull: false,
  })
  declare mimeType: string;

  @Column({
    type: DataType.INTEGER,
    field: 'byte_size',
    allowNull: false,
    defaultValue: 0,
  })
  declare byteSize: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: true,
  })
  declare width?: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: true,
  })
  declare height?: number;
}
