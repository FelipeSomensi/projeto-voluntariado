const prisma = require('../config/prisma');

/**
 * Camada Model de inscrições: acesso à tabela registrations via Prisma.
 */
const registrationModel = {
  /**
   * Verifica se o voluntário já está inscrito no evento.
   * @param {number} volunteerId - Id do voluntário.
   * @param {number} eventId - Id do evento.
   * @returns {Promise<boolean>} true se já existe a inscrição.
   */
  async exists(volunteerId, eventId) {
    const total = await prisma.registration.count({
      where: { volunteerId, eventId },
    });
    return total > 0;
  },

  /**
   * Inscreve um voluntário em um evento.
   * @param {number} volunteerId - Id do voluntário.
   * @param {number} eventId - Id do evento.
   * @returns {Promise<number>} Id da inscrição criada.
   */
  async create(volunteerId, eventId) {
    const registration = await prisma.registration.create({
      data: { volunteerId, eventId },
    });
    return registration.id;
  },

  /**
   * Lista os voluntários inscritos em um evento.
   * @param {number} eventId - Id do evento.
   * @returns {Promise<Array>} Voluntários inscritos, com a data da inscrição.
   */
  async findVolunteersByEvent(eventId) {
    const registrations = await prisma.registration.findMany({
      where: { eventId },
      orderBy: { registeredAt: 'asc' },
      include: { volunteer: true },
    });
    return registrations.map(({ volunteer, registeredAt }) => ({
      id: volunteer.id,
      name: volunteer.name,
      email: volunteer.email,
      phone: volunteer.phone,
      registered_at: registeredAt,
    }));
  },
};

module.exports = registrationModel;
