'use strict';

const crypto = require('crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .pbkdf2Sync(password, salt, 1000, 64, 'sha512')
    .toString('hex');
  return `${salt}:${hash}`;
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const passwordHash = hashPassword('Password123!');
    const now = new Date();

    await queryInterface.bulkInsert(
      'users',
      [
        {
          id: '11111111-1111-4111-8111-111111111111',
          email: 'alice@example.com',
          password_hash: passwordHash,
          display_name: 'Alice Johnson',
          created_at: now,
          updated_at: now,
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          email: 'bob@example.com',
          password_hash: passwordHash,
          display_name: 'Bob Smith',
          created_at: now,
          updated_at: now,
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          email: 'charlie@example.com',
          password_hash: passwordHash,
          display_name: 'Charlie Brown',
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: ['alice@example.com', 'bob@example.com', 'charlie@example.com'],
    });
  },
};
