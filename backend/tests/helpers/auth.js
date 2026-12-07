const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'segredo_de_teste';
process.env.JWT_EXPIRES_IN = '1h';

/**
 * Gera um token JWT válido para usar nos testes de integração.
 * @param {'admin'|'user'} role - Perfil do usuário.
 * @returns {string} Header Authorization pronto (Bearer TOKEN).
 */
function bearer(role) {
  const token = jwt.sign(
    { email: `${role}@ifrs.edu.br`, role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
  return `Bearer ${token}`;
}

module.exports = { bearer };
