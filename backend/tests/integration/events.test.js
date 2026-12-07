const { bearer } = require('../helpers/auth');

jest.mock('../../src/models/eventModel');
jest.mock('../../src/models/volunteerModel');
jest.mock('../../src/models/registrationModel');

const request = require('supertest');
const eventModel = require('../../src/models/eventModel');
const volunteerModel = require('../../src/models/volunteerModel');
const registrationModel = require('../../src/models/registrationModel');
const app = require('../../src/app');

const newEvent = {
  title: 'Mutirão Ambiental',
  description: 'Limpeza do rio',
  location: 'Parque da Cidade',
  event_date: '2026-12-05',
  max_volunteers: 10,
};

describe('GET /events', () => {
  it('200: lista eventos sem exigir login', async () => {
    eventModel.findAll.mockResolvedValue([{ id: 1, ...newEvent }]);

    const res = await request(app).get('/events');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.headers['content-type']).toMatch(/json/);
  });

  it('200: busca um evento pelo id', async () => {
    eventModel.findById.mockResolvedValue({ id: 1, ...newEvent });

    const res = await request(app).get('/events/1');

    expect(res.statusCode).toBe(200);
    expect(res.body.title).toBe('Mutirão Ambiental');
  });

  it('404: evento inexistente', async () => {
    eventModel.findById.mockResolvedValue(undefined);

    const res = await request(app).get('/events/999');

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe('Evento não encontrado');
  });

  it('500: erro inesperado não expõe detalhes internos', async () => {
    eventModel.findAll.mockRejectedValue(new Error('senha do banco: xyz'));

    const res = await request(app).get('/events');

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('Erro interno do servidor');
    expect(JSON.stringify(res.body)).not.toContain('xyz');
  });

  it('devolve o header X-Request-Id para rastrear o log', async () => {
    eventModel.findAll.mockResolvedValue([]);

    const res = await request(app).get('/events');

    expect(res.headers['x-request-id']).toBeDefined();
  });
});

describe('POST /events', () => {
  it('401: sem token', async () => {
    const res = await request(app).post('/events').send(newEvent);

    expect(res.statusCode).toBe(401);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it('403: usuário comum não pode cadastrar', async () => {
    const res = await request(app)
      .post('/events')
      .set('Authorization', bearer('user'))
      .send(newEvent);

    expect(res.statusCode).toBe(403);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it('201: admin cadastra e recebe o evento criado', async () => {
    eventModel.create.mockResolvedValue(4);
    eventModel.findById.mockResolvedValue({ id: 4, ...newEvent });

    const res = await request(app)
      .post('/events')
      .set('Authorization', bearer('admin'))
      .send(newEvent);

    expect(res.statusCode).toBe(201);
    expect(res.body).toMatchObject({ id: 4, title: 'Mutirão Ambiental' });
  });

  it('400: admin envia dados inválidos', async () => {
    const res = await request(app)
      .post('/events')
      .set('Authorization', bearer('admin'))
      .send({ ...newEvent, title: '' });

    expect(res.statusCode).toBe(400);
    expect(eventModel.create).not.toHaveBeenCalled();
  });

  it('400: limite de voluntários inválido', async () => {
    const res = await request(app)
      .post('/events')
      .set('Authorization', bearer('admin'))
      .send({ ...newEvent, max_volunteers: 0 });

    expect(res.statusCode).toBe(400);
  });
});

describe('PUT e DELETE /events/:id', () => {
  beforeEach(() => {
    eventModel.findById.mockResolvedValue({ id: 1, ...newEvent });
    eventModel.countRegistrations.mockResolvedValue(3);
  });

  it('403: usuário comum não pode alterar', async () => {
    const res = await request(app)
      .put('/events/1')
      .set('Authorization', bearer('user'))
      .send(newEvent);

    expect(res.statusCode).toBe(403);
  });

  it('200: admin altera o evento', async () => {
    const res = await request(app)
      .put('/events/1')
      .set('Authorization', bearer('admin'))
      .send(newEvent);

    expect(res.statusCode).toBe(200);
    expect(eventModel.update).toHaveBeenCalledTimes(1);
  });

  it('400: limite menor que os inscritos', async () => {
    const res = await request(app)
      .put('/events/1')
      .set('Authorization', bearer('admin'))
      .send({ ...newEvent, max_volunteers: 2 });

    expect(res.statusCode).toBe(400);
  });

  it('204: admin exclui o evento', async () => {
    const res = await request(app)
      .delete('/events/1')
      .set('Authorization', bearer('admin'));

    expect(res.statusCode).toBe(204);
    expect(eventModel.remove).toHaveBeenCalledWith(1);
  });

  it('404: excluir evento inexistente', async () => {
    eventModel.findById.mockResolvedValue(undefined);

    const res = await request(app)
      .delete('/events/999')
      .set('Authorization', bearer('admin'));

    expect(res.statusCode).toBe(404);
  });

  it('403: usuário comum não pode excluir', async () => {
    const res = await request(app)
      .delete('/events/1')
      .set('Authorization', bearer('user'));

    expect(res.statusCode).toBe(403);
    expect(eventModel.remove).not.toHaveBeenCalled();
  });
});

describe('POST /events/:id/volunteers (limite de voluntários)', () => {
  beforeEach(() => {
    eventModel.findById.mockResolvedValue({ id: 1, max_volunteers: 2 });
    volunteerModel.findById.mockResolvedValue({ id: 10 });
    registrationModel.exists.mockResolvedValue(false);
  });

  it('201: inscreve quando há vaga', async () => {
    eventModel.countRegistrations.mockResolvedValue(1);

    const res = await request(app)
      .post('/events/1/volunteers')
      .set('Authorization', bearer('admin'))
      .send({ volunteer_id: 10 });

    expect(res.statusCode).toBe(201);
    expect(registrationModel.create).toHaveBeenCalledWith(10, 1);
  });

  it('400: evento lotado', async () => {
    eventModel.countRegistrations.mockResolvedValue(2);

    const res = await request(app)
      .post('/events/1/volunteers')
      .set('Authorization', bearer('admin'))
      .send({ volunteer_id: 10 });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/lotado/);
  });

  it('409: voluntário já inscrito', async () => {
    registrationModel.exists.mockResolvedValue(true);

    const res = await request(app)
      .post('/events/1/volunteers')
      .set('Authorization', bearer('admin'))
      .send({ volunteer_id: 10 });

    expect(res.statusCode).toBe(409);
  });

  it('401: sem token', async () => {
    const res = await request(app)
      .post('/events/1/volunteers')
      .send({ volunteer_id: 10 });

    expect(res.statusCode).toBe(401);
  });
});
