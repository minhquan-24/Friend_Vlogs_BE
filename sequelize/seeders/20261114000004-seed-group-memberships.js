'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      'group_memberships',
      [
        {
          id: '10101010-1010-4010-8010-101010101010',
          group_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          user_id: '11111111-1111-4111-8111-111111111111', // Alice (Owner)
          role: 'OWNER',
          joined_at: now,
          created_at: now,
          updated_at: now,
        },
        {
          id: '20202020-2020-4020-8020-202020202020',
          group_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          user_id: '22222222-2222-4222-8222-222222222222', // Bob (Member)
          role: 'MEMBER',
          joined_at: now,
          created_at: now,
          updated_at: now,
        },
        {
          id: '30303030-3030-4030-8030-303030303030',
          group_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          user_id: '33333333-3333-4333-8333-333333333333', // Charlie (Member)
          role: 'MEMBER',
          joined_at: now,
          created_at: now,
          updated_at: now,
        },
        {
          id: '40404040-4040-4040-8040-404040404040',
          group_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          user_id: '22222222-2222-4222-8222-222222222222', // Bob (Owner)
          role: 'OWNER',
          joined_at: now,
          created_at: now,
          updated_at: now,
        },
        {
          id: '50505050-5050-4050-8050-505050505050',
          group_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          user_id: '11111111-1111-4111-8111-111111111111', // Alice (Member)
          role: 'MEMBER',
          joined_at: now,
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('group_memberships', {
      group_id: [
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      ],
    });
  },
};
