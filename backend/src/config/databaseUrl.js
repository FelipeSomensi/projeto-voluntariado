require('dotenv').config({ quiet: true });

/**
 * Monta a URL de conexão com o MySQL.
 * Usa DATABASE_URL quando existir; caso contrário, combina as variáveis
 * DB_HOST, DB_PORT, DB_USER, DB_PASSWORD e DB_NAME (com a senha codificada,
 * para suportar caracteres especiais como @ ou #).
 * @returns {string} URL no formato mysql://usuario:senha@host:porta/banco
 */
function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  const user = encodeURIComponent(DB_USER ?? '');
  const password = encodeURIComponent(DB_PASSWORD ?? '');
  return `mysql://${user}:${password}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;
}

module.exports = { getDatabaseUrl };
