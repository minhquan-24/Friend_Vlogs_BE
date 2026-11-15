require('dotenv').config();

const dbUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;

const baseConfig = dbUrl
  ? {
      url: dbUrl,
      dialect: 'postgres',
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
      logging: false,
    }
  : {
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 5432),
      dialect: 'postgres',
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
      logging: false,
    };

module.exports = {
  development: baseConfig,
  test: baseConfig,
  production: baseConfig,
};
