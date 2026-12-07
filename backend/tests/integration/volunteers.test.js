const { bearer } = require('../helpers/auth');

jest.mock('../../src/models/volunteerModel');

const request = require('supertest');
const volunteerModel = require('../../src/models/volunteerModel');
const app = require('../../src/app');

const ana = { name: 'Ana Souza', email: 'ana@email.com', phone: '(54) 9' };

describe('/volunteers', () => {
  it('401: listagem exige login', async () => {
    const res = await request(app).get('/volunteers');

    expect(res.statusCode).toBe(401);
  });

  it('200: usuário comum lista voluntários', async () => {
    volunteerModel.findAll.mockResolvedValue([{ id: 1, ...ana }]);

    const res = await request(app)
      .get('/volunteers')
      .set('Authorization', bearer('user'));

    expect(res.statusCode).toBe(200);
    expect(res.body[0].name).toBe('Ana Souza');
  });

  it('404: voluntário inexistente', async () => {
    volunteerModel.findById.mockResolvedValue(undefined);

    const res = await request(app)
      .get('/volunteers/99')
      .set('Authorization', bearer('user'));

    expect(res.statusCode).toBe(404);
  });

  it('403: usuário comum não cadastra voluntário', async () => {
    const res = await request(app)
      .post('/volunteers')
      .set('Authorization', bearer('user'))
      .send(ana);

    expect(res.statusCode).toBe(403);
  });

  it('201: admin cadastra voluntário', async () => {
    volunteerModel.findByEmail.mockResolvedValue(undefined);
    volunteerModel.create.mockResolvedValue(7);
    volunteerModel.findById.mockResolvedValue({ id: 7, ...ana });

    const res = await request(app)
      .post('/volunteers')
      .set('Authorization', bearer('admin'))
      .send(ana);

    expect(res.statusCode).toBe(201);
    expect(res.body.id).toBe(7);
  });

  it('400: e-mail inválido', async () => {
    const res = await request(app)
      .post('/volunteers')
      .set('Authorization', bearer('admin'))
      .send({ ...ana, email: 'invalido' });

    expect(res.statusCode).toBe(400);
  });

  it('409: e-mail já cadastrado', async () => {
    volunteerModel.findByEmail.mockResolvedValue({ id: 2 });

    const res = await request(app)
      .post('/volunteers')
      .set('Authorization', bearer('admin'))
      .send(ana);

    expect(res.statusCode).toBe(409);
  });

  it('204: admin exclui voluntário', async () => {
    volunteerModel.findById.mockResolvedValue({ id: 1, ...ana });

    const res = await request(app)
      .delete('/volunteers/1')
      .set('Authorization', bearer('admin'));

    expect(res.statusCode).toBe(204);
  });
});
