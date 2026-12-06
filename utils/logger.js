const winston = require('winston');
const { Logtail } = require('@logtail/node');
const { LogtailTransport } = require('@logtail/winston');

const transports = [
  new winston.transports.File({ filename: 'error.log', level: 'error' }),
  new winston.transports.Console()
];

// Подключаем отправку в Better Stack (Logtail), если заданы токен и endpoint
const logtailToken = process.env.LOGTAIL_SOURCE_TOKEN?.trim();
const logtailEndpoint = process.env.LOGTAIL_ENDPOINT?.trim();

if (logtailToken && logtailEndpoint) {
  const endpointUrl = logtailEndpoint.startsWith('http')
    ? logtailEndpoint
    : `https://${logtailEndpoint}`;

  const logtail = new Logtail(logtailToken, { endpoint: endpointUrl });
  transports.push(new LogtailTransport(logtail));
}

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports
});

module.exports = logger;