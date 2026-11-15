'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    await queryInterface.bulkInsert(
      'daily_challenges',
      [
        {
          id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          challenge_date: today,
          display_order: 1,
          prompt: 'Share one small thing that made today easier',
          created_at: now,
          updated_at: now,
        },
        {
          id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
          challenge_date: today,
          display_order: 2,
          prompt: 'Show something green near you',
          created_at: now,
          updated_at: now,
        },
        {
          id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
          challenge_date: today,
          display_order: 3,
          prompt: 'Your view right now',
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('daily_challenges', {
      id: [
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      ],
    });
  },
};
