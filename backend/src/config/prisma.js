const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
const { PrismaClient } = require('../../generated/prisma/client.mts');
const { getDatabaseUrl } = require('./databaseUrl');

const adapter = new PrismaMariaDb(getDatabaseUrl());

/**
 * Instância única do Prisma Client, compartilhada por toda a aplicação.
 * O adaptador "mariadb" atende tanto MariaDB quanto MySQL.
 */
const prisma = new PrismaClient({ adapter });

module.exports = prisma;
