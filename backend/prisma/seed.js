const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');

const DEFAULT_PASSWORD = '123456';

const users = [
  { email: 'admin@ifrs.edu.br', role: 'admin' },
  { email: 'usuario@ifrs.edu.br', role: 'user' },
];

const volunteers = [
  { name: 'Ana Souza', email: 'ana.souza@email.com', phone: '(54) 99111-1111' },
  {
    name: 'Bruno Lima',
    email: 'bruno.lima@email.com',
    phone: '(54) 99222-2222',
  },
  {
    name: 'Carla Mendes',
    email: 'carla.mendes@email.com',
    phone: '(54) 99333-3333',
  },
  {
    name: 'Diego Pereira',
    email: 'diego.pereira@email.com',
    phone: '(54) 99444-4444',
  },
  {
    name: 'Elisa Rocha',
    email: 'elisa.rocha@email.com',
    phone: '(54) 99555-5555',
  },
];

const events = [
  {
    title: 'Campanha de Doação de Sangue',
    description: 'Apoio à organização e recepção dos doadores.',
    location: 'Campus Bento Gonçalves',
    eventDate: new Date('2026-11-10'),
    maxVolunteers: 5,
    volunteerEmails: [
      'ana.souza@email.com',
      'bruno.lima@email.com',
      'carla.mendes@email.com',
    ],
  },
  {
    title: 'Arrecadação de Alimentos',
    description: 'Coleta e separação de alimentos não perecíveis.',
    location: 'Ginásio Municipal',
    eventDate: new Date('2026-11-20'),
    maxVolunteers: 8,
    volunteerEmails: ['ana.souza@email.com', 'diego.pereira@email.com'],
  },
  {
    title: 'Mutirão Ambiental',
    description: 'Limpeza e plantio de mudas na margem do rio.',
    location: 'Parque da Cidade',
    eventDate: new Date('2026-12-05'),
    maxVolunteers: 10,
    volunteerEmails: ['elisa.rocha@email.com'],
  },
];

/**
 * Cria (ou mantém, se já existirem) os usuários de exemplo.
 * A senha de todos é "123456", armazenada como hash bcrypt.
 */
async function seedUsers() {
  const password = await bcrypt.hash(DEFAULT_PASSWORD, 10);
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: { ...user, password },
    });
  }
}

/** Cria (ou mantém) os voluntários de exemplo, identificados pelo e-mail. */
async function seedVolunteers() {
  for (const volunteer of volunteers) {
    await prisma.volunteer.upsert({
      where: { email: volunteer.email },
      update: {},
      create: volunteer,
    });
  }
}

/**
 * Cria (ou mantém) os eventos de exemplo e as inscrições de cada um.
 * O evento é localizado pelo título; a inscrição, pelo par voluntário + evento.
 */
async function seedEventsAndRegistrations() {
  for (const { volunteerEmails, ...data } of events) {
    const event =
      (await prisma.event.findFirst({ where: { title: data.title } })) ??
      (await prisma.event.create({ data }));

    for (const email of volunteerEmails) {
      const volunteer = await prisma.volunteer.findUniqueOrThrow({
        where: { email },
      });
      await prisma.registration.upsert({
        where: {
          volunteerId_eventId: {
            volunteerId: volunteer.id,
            eventId: event.id,
          },
        },
        update: {},
        create: { volunteerId: volunteer.id, eventId: event.id },
      });
    }
  }
}

async function main() {
  await seedUsers();
  await seedVolunteers();
  await seedEventsAndRegistrations();
  console.log('Seed concluído: usuários, voluntários, eventos e inscrições.');
}

main()
  .catch((error) => {
    console.error('Falha ao executar o seed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
