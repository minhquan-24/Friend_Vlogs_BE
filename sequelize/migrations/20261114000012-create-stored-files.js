'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('stored_files', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      original_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      file_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      file_path: {
        type: Sequelize.STRING(1024),
        allowNull: false,
      },
      url: {
        type: Sequelize.STRING(1024),
        allowNull: false,
      },
      mime_type: {
        type: Sequelize.STRING(128),
        defaultValue: 'application/octet-stream',
        allowNull: false,
      },
      byte_size: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
      checksum: {
        type: Sequelize.STRING(64),
        allowNull: true,
      },
      folder: {
        type: Sequelize.STRING(128),
        defaultValue: 'images',
        allowNull: false,
      },
      uploader_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      width: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      height: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('stored_files');
  },
};
