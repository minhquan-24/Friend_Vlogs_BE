'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      'post_reactions',
      [
        {
          id: '77777777-7777-4777-8777-777777777771',
          post_id: '99999999-9999-4999-8999-999999999991',
          user_id: '22222222-2222-4222-8222-222222222222', // Bob reacted to Alice's post
          reaction_type: 'HEART',
          created_at: now,
          updated_at: now,
        },
        {
          id: '77777777-7777-4777-8777-777777777772',
          post_id: '99999999-9999-4999-8999-999999999992',
          user_id: '11111111-1111-4111-8111-111111111111', // Alice reacted to Bob's post
          reaction_type: 'HEART',
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('post_reactions', {
      id: [
        '77777777-7777-4777-8777-777777777771',
        '77777777-7777-4777-8777-777777777772',
      ],
    });
  },
};
