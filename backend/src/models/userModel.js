const prisma = require('../config/prisma');

/**
 * Camada Model de usuários: acesso ao banco via Prisma.
 */
const userModel = {
  /**
   * Busca um usuário pelo e-mail.
   * @param {string} email - E-mail do usuário.
   * @returns {Promise<object|undefined>} Usuário (id, email, password, role), ou undefined se não existir.
   */
  async findByEmail(email) {
    const user = await prisma.user.findUnique({ where: { email } });
    return user ?? undefined;
  },

  /**
   * Cria um usuário.
   * @param {{email: string, password: string, role: 'admin'|'user'}} data - Dados do usuário (senha já em hash).
   * @returns {Promise<number>} Id do usuário criado.
   */
  async create({ email, password, role }) {
    const user = await prisma.user.create({ data: { email, password, role } });
    return user.id;
  },
};

module.exports = userModel;
