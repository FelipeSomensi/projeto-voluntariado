jest.mock('../../src/models/eventModel');
jest.mock('../../src/models/volunteerModel');
jest.mock('../../src/models/registrationModel');

const eventModel = require('../../src/models/eventModel');
const volunteerModel = require('../../src/models/volunteerModel');
const registrationModel = require('../../src/models/registrationModel');
const registrationService = require('../../src/services/registrationService');

describe('registrationService', () => {
  describe('register', () => {
    beforeEach(() => {
      eventModel.findById.mockResolvedValue({ id: 1, max_volunteers: 5 });
      volunteerModel.findById.mockResolvedValue({ id: 10 });
      registrationModel.exists.mockResolvedValue(false);
      eventModel.countRegistrations.mockResolvedValue(2);
    });

    it('inscreve o voluntário quando há vaga', async () => {
      const result = await registrationService.register(1, 10);

      expect(registrationModel.create).toHaveBeenCalledWith(10, 1);
      expect(result).toEqual({
        message: 'Inscrição realizada com sucesso',
        event_id: 1,
        volunteer_id: 10,
      });
    });

    it('permite a última vaga (inscritos = limite - 1)', async () => {
      eventModel.countRegistrations.mockResolvedValue(4);

      await registrationService.register(1, 10);

      expect(registrationModel.create).toHaveBeenCalledTimes(1);
    });

    it('lança 400 quando o evento está lotado', async () => {
      eventModel.countRegistrations.mockResolvedValue(5);

      await expect(registrationService.register(1, 10)).rejects.toMatchObject({
        statusCode: 400,
        message: 'Evento lotado: limite de voluntários atingido',
      });
      expect(registrationModel.create).not.toHaveBeenCalled();
    });

    it('lança 409 quando o voluntário já está inscrito', async () => {
      registrationModel.exists.mockResolvedValue(true);

      await expect(registrationService.register(1, 10)).rejects.toMatchObject({
        statusCode: 409,
      });
      expect(registrationModel.create).not.toHaveBeenCalled();
    });

    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(registrationService.register(99, 10)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Evento não encontrado',
      });
    });

    it('lança 404 quando o voluntário não existe', async () => {
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(registrationService.register(1, 99)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Voluntário não encontrado',
      });
    });

    it.each([undefined, null, '10', 1.5])(
      'lança 400 quando volunteer_id é %p',
      async (volunteerId) => {
        await expect(
          registrationService.register(1, volunteerId),
        ).rejects.toMatchObject({ statusCode: 400 });
        expect(eventModel.findById).not.toHaveBeenCalled();
      },
    );
  });

  describe('listByEvent', () => {
    it('lista os voluntários inscritos', async () => {
      eventModel.findById.mockResolvedValue({ id: 1 });
      registrationModel.findVolunteersByEvent.mockResolvedValue([{ id: 10 }]);

      const list = await registrationService.listByEvent(1);

      expect(list).toEqual([{ id: 10 }]);
    });

    it('lança 404 quando o evento não existe', async () => {
      eventModel.findById.mockResolvedValue(undefined);

      await expect(registrationService.listByEvent(99)).rejects.toMatchObject({
        statusCode: 404,
      });
      expect(registrationModel.findVolunteersByEvent).not.toHaveBeenCalled();
    });
  });
});