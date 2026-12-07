const prisma = require('../config/prisma');

/**
 * Converte um registro do Prisma (camelCase) para o formato da API (snake_case).
 * @param {object|null} event - Evento retornado pelo Prisma.
 * @returns {object|undefined} Evento no formato da API, ou undefined se não existir.
 */
function toApi(event) {
  if (!event) return undefined;
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    event_date: event.eventDate,
    max_volunteers: event.maxVolunteers,
    created_at: event.createdAt,
  };
}

/**
 * Converte os dados recebidos da API (snake_case) para o formato do Prisma.
 * @param {object} data - Dados do evento no formato da API.
 * @returns {object} Dados prontos para o Prisma.
 */
function toPrisma({
  title,
  description,
  location,
  event_date,
  max_volunteers,
}) {
  return {
    title,
    description,
    location,
    eventDate: new Date(event_date),
    maxVolunteers: max_volunteers,
  };
}

/**
 * Camada Model de eventos: acesso ao banco via Prisma.
 */
const eventModel = {
  /**
   * Lista todos os eventos, do mais próximo ao mais distante.
   * @returns {Promise<Array>} Lista de eventos.
   */
  async findAll() {
    const events = await prisma.event.findMany({
      orderBy: { eventDate: 'asc' },
    });
    return events.map(toApi);
  },

  /**
   * Busca um evento pelo id.
   * @param {number} id - Id do evento.
   * @returns {Promise<object|undefined>} O evento, ou undefined se não existir.
   */
  async findById(id) {
    return toApi(await prisma.event.findUnique({ where: { id } }));
  },

  /**
   * Cria um evento.
   * @param {object} data - Dados do evento (title, description, location, event_date, max_volunteers).
   * @returns {Promise<number>} Id do evento criado.
   */
  async create(data) {
    const event = await prisma.event.create({ data: toPrisma(data) });
    return event.id;
  },

  /**
   * Atualiza um evento.
   * @param {number} id - Id do evento.
   * @param {object} data - Novos dados do evento.
   * @returns {Promise<boolean>} true se algum registro foi alterado.
   */
  async update(id, data) {
    const { count } = await prisma.event.updateMany({
      where: { id },
      data: toPrisma(data),
    });
    return count > 0;
  },

  /**
   * Exclui um evento (as inscrições são removidas em cascata).
   * @param {number} id - Id do evento.
   * @returns {Promise<boolean>} true se algum registro foi excluído.
   */
  async remove(id) {
    const { count } = await prisma.event.deleteMany({ where: { id } });
    return count > 0;
  },

  /**
   * Conta quantos voluntários estão inscritos no evento.
   * @param {number} eventId - Id do evento.
   * @returns {Promise<number>} Total de inscrições.
   */
  async countRegistrations(eventId) {
    return prisma.registration.count({ where: { eventId } });
  },
};

module.exports = eventModel;
