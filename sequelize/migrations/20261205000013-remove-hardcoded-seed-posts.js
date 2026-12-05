'use strict';

const SEEDED_POST_IDS = [
  '99999999-9999-4999-8999-999999999991',
  '99999999-9999-4999-8999-999999999992',
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkDelete('post_reactions', {
      post_id: SEEDED_POST_IDS,
    });
    await queryInterface.bulkDelete('post_images', {
      post_id: SEEDED_POST_IDS,
    });
    await queryInterface.bulkDelete('posts', {
      id: SEEDED_POST_IDS,
    });
  },

  async down() {
    // Cleanup migration: intentionally does not re-insert hardcoded demo images.
  },
};
