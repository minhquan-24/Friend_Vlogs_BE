'use strict';

const crypto = require('crypto');

function hashInviteCode(code) {
  const pepper = process.env.INVITE_CODE_PEPPER || 'daily-crew-invite-pepper-2026';
  return crypto
    .createHmac('sha256', pepper)
    .update(code.trim().toUpperCase())
    .digest('hex');
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      'groups',
      [
        {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          name: 'Daily Habits Crew',
          owner_user_id: '11111111-1111-4111-8111-111111111111', // Alice
          invite_code_hash: hashInviteCode('CREW24'),
          invite_code_rotated_at: now,
          created_at: now,
          updated_at: now,
        },
        {
          id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          name: 'Fitness & Morning Walk',
          owner_user_id: '22222222-2222-4222-8222-222222222222', // Bob
          invite_code_hash: hashInviteCode('CREW99'),
          invite_code_rotated_at: now,
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('groups', {
      id: [
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      ],
    });
  },
};
