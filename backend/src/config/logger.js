const winston = require('winston');

// Formato base: adiciona a hora e captura o stack de erros
const baseFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
);

// Formato do console em desenvolvimento: colorido e legível
const devConsoleFormat = winston.format.combine(
  baseFormat,
  winston.format.colorize({ all: true }),
  winston.format.printf((info) => {
    const { timestamp, level, message, ...meta } = info;
    const extra = Object.keys(meta).length ? JSON.stringify(meta) : '';
    return `[${timestamp}] ${level}: ${message} ${extra}`;
  }),
);

/**
 * Logger estruturado da aplicação (Winston).
 * Destinos: console e arquivo logs/app.log (formato JSON).
 * Fica silencioso quando NODE_ENV=test, para não poluir os testes.
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: baseFormat,
  silent: process.env.NODE_ENV === 'test',
  transports: [
    new winston.transports.Console({
      format:
        process.env.NODE_ENV === 'development'
          ? devConsoleFormat
          : winston.format.json(),
    }),
    new winston.transports.File({
      filename: 'logs/app.log',
      format: winston.format.json(),
      maxsize: 5 * 1024 * 1024, // 5 MB por arquivo
      maxFiles: 3, // guarda até 3 arquivos
    }),
  ],
});

module.exports = logger;
