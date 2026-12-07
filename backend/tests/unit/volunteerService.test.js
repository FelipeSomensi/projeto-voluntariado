jest.mock('../../src/models/volunteerModel');

const volunteerModel = require('../../src/models/volunteerModel');
const volunteerService = require('../../src/services/volunteerService');

const validVolunteer = {
  name: 'Ana Souza',
  email: 'ana.souza@email.com',
  phone: '(54) 99111-1111',
};

describe('volunteerService', () => {
  describe('getById', () => {
    it('retorna o voluntário quando ele existe', async () => {
      volunteerModel.findById.mockResolvedValue({ id: 1, ...validVolunteer });

      const volunteer = await volunteerService.getById(1);

      expect(volunteer.name).toBe('Ana Souza');
    });

    it('lança 404 quando o voluntário não existe', async () => {
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(volunteerService.getById(99)).rejects.toMatchObject({
        statusCode: 404,
        message: 'Voluntário não encontrado',
      });
    });
  });

  describe('create', () => {
    it('cria o voluntário e devolve o registro salvo', async () => {
      volunteerModel.findByEmail.mockResolvedValue(undefined);
      volunteerModel.create.mockResolvedValue(6);
      volunteerModel.findById.mockResolvedValue({ id: 6, ...validVolunteer });

      const volunteer = await volunteerService.create(validVolunteer);

      expect(volunteerModel.create).toHaveBeenCalledWith(validVolunteer);
      expect(volunteer.id).toBe(6);
    });

    it.each([
      ['sem nome', { ...validVolunteer, name: '' }],
      ['sem e-mail', { ...validVolunteer, email: undefined }],
    ])('lança 400 %s', async (_nome, data) => {
      await expect(volunteerService.create(data)).rejects.toMatchObject({
        statusCode: 400,
        message: 'Nome e e-mail são obrigatórios',
      });
      expect(volunteerModel.create).not.toHaveBeenCalled();
    });

    it.each(['semarroba.com', 'a@b', 'a b@c.com'])(
      'lança 400 para o e-mail inválido %p',
      async (email) => {
        await expect(
          volunteerService.create({ ...validVolunteer, email }),
        ).rejects.toMatchObject({
          statusCode: 400,
          message: 'E-mail inválido',
        });
      },
    );

    it('lança 409 quando o e-mail já pertence a outro voluntário', async () => {
      volunteerModel.findByEmail.mockResolvedValue({ id: 2 });

      await expect(
        volunteerService.create(validVolunteer),
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(volunteerModel.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    beforeEach(() => {
      volunteerModel.findById.mockResolvedValue({ id: 1, ...validVolunteer });
    });

    it('permite manter o próprio e-mail', async () => {
      volunteerModel.findByEmail.mockResolvedValue({ id: 1 });

      await volunteerService.update(1, validVolunteer);

      expect(volunteerModel.update).toHaveBeenCalledWith(1, validVolunteer);
    });

    it('lança 409 ao usar o e-mail de outro voluntário', async () => {
      volunteerModel.findByEmail.mockResolvedValue({ id: 2 });

      await expect(
        volunteerService.update(1, validVolunteer),
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(volunteerModel.update).not.toHaveBeenCalled();
    });

    it('lança 404 quando o voluntário não existe', async () => {
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(
        volunteerService.update(99, validVolunteer),
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('remove', () => {
    it('exclui o voluntário existente', async () => {
      volunteerModel.findById.mockResolvedValue({ id: 1, ...validVolunteer });

      await volunteerService.remove(1);

      expect(volunteerModel.remove).toHaveBeenCalledWith(1);
    });

    it('lança 404 e não exclui quando não existe', async () => {
      volunteerModel.findById.mockResolvedValue(undefined);

      await expect(volunteerService.remove(99)).rejects.toMatchObject({
        statusCode: 404,
      });
      expect(volunteerModel.remove).not.toHaveBeenCalled();
    });
  });
});