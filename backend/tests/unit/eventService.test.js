jest.mock('../../src/models/eventModel');

const eventModel = require('../../src/models/eventModel');
const eventService = require('../../src/services/eventService');

const validEvent = {
  title: 'Campanha de Doação de Sangue',
  description: 'Apoio aos doadores',
  location: 'Campus Bento Gonçalves',
  event_date: '2026-11-10',
  max_volunteers: 5,
};

describe('eventService', () => {
  describe('getById', () => {
    it('retorna o evento quando ele existe', async () => {
      eventModel.findById.mockResolvedValue({ id: 1, ...validEvent });

      const event = await eventService.getById(1);

      expect(event.id).toBe(1);
      expect(eventModel.findById).toHaveBeenCalledWith(1);
    });

    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.getById(99)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Evento não encontrado',
      });
    });
  });

  describe('create', () => {
    it('cria o evento e devolve o registro salvo', async () => {
      eventModel.create.mockResolvedValue(7);
      eventModel.findById.mockResolvedValue({ id: 7, ...validEvent });

      const event = await eventService.create(validEvent);

      expect(eventModel.create).toHaveBeenCalledWith(validEvent);
      expect(event.id).toBe(7);
    });

    it.each([
      ['sem título', { ...validEvent, title: '' }],
      ['sem local', { ...validEvent, location: undefined }],
      ['sem data', { ...validEvent, event_date: null }],
    ])('lança 400 %s', async (_nome, data) => {
      await expect(eventService.create(data)).rejects.toMatchObject({
        statusCode: 400,
        message: 'Título, local e data são obrigatórios',
      });
      expect(eventModel.create).not.toHaveBeenCalled();
    });

    it.each([0, -3, 2.5, '10', undefined])(
      'lança 400 quando max_volunteers é %p',
      async (max) => {
        await expect(
          eventService.create({ ...validEvent, max_volunteers: max }),
        ).rejects.toMatchObject({ statusCode: 400 });
        expect(eventModel.create).not.toHaveBeenCalled();
      },
    );
  });

  describe('update', () => {
    beforeEach(() => {
      eventModel.findById.mockResolvedValue({ id: 1, ...validEvent });
    });

    it('atualiza quando o novo limite comporta os inscritos', async () => {
      eventModel.countRegistrations.mockResolvedValue(3);

      await eventService.update(1, { ...validEvent, max_volunteers: 3 });

      expect(eventModel.update).toHaveBeenCalledTimes(1);
    });

    it('lança 400 ao reduzir o limite abaixo dos inscritos', async () => {
      eventModel.countRegistrations.mockResolvedValue(4);

      await expect(
        eventService.update(1, { ...validEvent, max_volunteers: 2 }),
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(eventModel.update).not.toHaveBeenCalled();
    });

    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.update(99, validEvent)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('remove', () => {
    it('exclui o evento existente', async () => {
      eventModel.findById.mockResolvedValue({ id: 1, ...validEvent });

      await eventService.remove(1);

      expect(eventModel.remove).toHaveBeenCalledWith(1);
    });

    it('lança 404 e não exclui quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(eventService.remove(99)).rejects.toMatchObject({
        statusCode: 404,
      });
      expect(eventModel.remove).not.toHaveBeenCalled();
    });
  });
});
