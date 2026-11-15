'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      'posts',
      [
        {
          id: '99999999-9999-4999-8999-999999999991',
          group_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          author_id: '11111111-1111-4111-8111-111111111111', // Alice
          challenge_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', // Challenge 1
          caption: 'Enjoying a warm cup of coffee this morning!',
          created_at: now,
          updated_at: now,
        },
        {
          id: '99999999-9999-4999-8999-999999999992',
          group_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          author_id: '22222222-2222-4222-8222-222222222222', // Bob
          challenge_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', // Challenge 2
          caption: 'My succulent plant on the balcony.',
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('posts', {
      id: [
        '99999999-9999-4999-8999-999999999991',
        '99999999-9999-4999-8999-999999999992',
      ],
    });
  },
};
