const { defineConfig } = require('prisma/config');
const { getDatabaseUrl } = require('./src/config/databaseUrl');

module.exports = defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.js',
  },
  datasource: {
    url: getDatabaseUrl(),
  },
});
