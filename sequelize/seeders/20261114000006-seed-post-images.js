'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      'post_images',
      [
        {
          id: '88888888-8888-4888-8888-888888888881',
          post_id: '99999999-9999-4999-8999-999999999991',
          uploader_id: '11111111-1111-4111-8111-111111111111',
          object_key: 'seed/coffee-cup.jpg',
          image_url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&q=80',
          mime_type: 'image/jpeg',
          byte_size: 104857,
          width: 800,
          height: 600,
          created_at: now,
          updated_at: now,
        },
        {
          id: '88888888-8888-4888-8888-888888888882',
          post_id: '99999999-9999-4999-8999-999999999992',
          uploader_id: '22222222-2222-4222-8222-222222222222',
          object_key: 'seed/green-plant.jpg',
          image_url: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&q=80',
          mime_type: 'image/jpeg',
          byte_size: 98304,
          width: 800,
          height: 600,
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('post_images', {
      id: [
        '88888888-8888-4888-8888-888888888881',
        '88888888-8888-4888-8888-888888888882',
      ],
    });
  },
};
