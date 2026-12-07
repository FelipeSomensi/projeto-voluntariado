/**
 * Substitui src/config/prisma.js nos testes.
 * O cliente gerado pelo Prisma é TypeScript (.mts), que o Jest não carrega.
 * Como os testes mockam os Models, a conexão real nunca é usada.
 */
module.exports = {};
