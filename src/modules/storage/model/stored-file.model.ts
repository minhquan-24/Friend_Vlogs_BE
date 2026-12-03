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
  tableName: 'stored_files',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class StoredFile extends Model<StoredFile> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @Column({
    type: DataType.STRING(255),
    field: 'original_name',
    allowNull: false,
  })
  declare originalName: string;

  @Column({
    type: DataType.STRING(255),
    field: 'file_name',
    allowNull: false,
    unique: true,
  })
  declare fileName: string;

  @Column({
    type: DataType.STRING(1024),
    field: 'file_path',
    allowNull: false,
  })
  declare filePath: string;

  @Column({
    type: DataType.STRING(1024),
    field: 'url',
    allowNull: false,
  })
  declare url: string;

  @Column({
    type: DataType.STRING(128),
    field: 'mime_type',
    allowNull: false,
    defaultValue: 'application/octet-stream',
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
    type: DataType.STRING(64),
    field: 'checksum',
    allowNull: true,
  })
  declare checksum?: string;

  @Column({
    type: DataType.STRING(128),
    field: 'folder',
    allowNull: false,
    defaultValue: 'images',
  })
  declare folder: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    field: 'uploader_id',
    allowNull: true,
  })
  declare uploaderId?: string;

  @BelongsTo(() => User)
  declare uploader?: User;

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
