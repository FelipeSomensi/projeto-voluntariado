const prisma = require('../config/prisma');

/**
 * Converte um registro do Prisma (camelCase) para o formato da API (snake_case).
 * @param {object|null} volunteer - Voluntário retornado pelo Prisma.
 * @returns {object|undefined} Voluntário no formato da API, ou undefined se não existir.
 */
function toApi(volunteer) {
  if (!volunteer) return undefined;
  return {
    id: volunteer.id,
    name: volunteer.name,
    email: volunteer.email,
    phone: volunteer.phone,
    created_at: volunteer.createdAt,
  };
}

/**
 * Camada Model de voluntários: acesso ao banco via Prisma.
 */
const volunteerModel = {
  /**
   * Lista todos os voluntários em ordem alfabética.
   * @returns {Promise<Array>} Lista de voluntários.
   */
  async findAll() {
    const volunteers = await prisma.volunteer.findMany({
      orderBy: { name: 'asc' },
    });
    return volunteers.map(toApi);
  },

  /**
   * Busca um voluntário pelo id.
   * @param {number} id - Id do voluntário.
   * @returns {Promise<object|undefined>} O voluntário, ou undefined se não existir.
   */
  async findById(id) {
    return toApi(await prisma.volunteer.findUnique({ where: { id } }));
  },

  /**
   * Busca um voluntário pelo e-mail.
   * @param {string} email - E-mail do voluntário.
   * @returns {Promise<object|undefined>} O voluntário, ou undefined se não existir.
   */
  async findByEmail(email) {
    return toApi(await prisma.volunteer.findUnique({ where: { email } }));
  },

  /**
   * Cria um voluntário.
   * @param {{name: string, email: string, phone?: string}} data - Dados do voluntário.
   * @returns {Promise<number>} Id do voluntário criado.
   */
  async create({ name, email, phone }) {
    const volunteer = await prisma.volunteer.create({
      data: { name, email, phone },
    });
    return volunteer.id;
  },

  /**
   * Atualiza um voluntário.
   * @param {number} id - Id do voluntário.
   * @param {{name: string, email: string, phone?: string}} data - Novos dados.
   * @returns {Promise<boolean>} true se algum registro foi alterado.
   */
  async update(id, { name, email, phone }) {
    const { count } = await prisma.volunteer.updateMany({
      where: { id },
      data: { name, email, phone },
    });
    return count > 0;
  },

  /**
   * Exclui um voluntário (as inscrições são removidas em cascata).
   * @param {number} id - Id do voluntário.
   * @returns {Promise<boolean>} true se algum registro foi excluído.
   */
  async remove(id) {
    const { count } = await prisma.volunteer.deleteMany({ where: { id } });
    return count > 0;
  },
};

module.exports = volunteerModel;
