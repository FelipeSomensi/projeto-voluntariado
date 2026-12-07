const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');

const specification = require('./config/swagger');
const requestLogger = require('./middlewares/requestLogger');
const eventRoutes = require('./routes/eventRoutes');
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const volunteerRoutes = require('./routes/volunteerRoutes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(requestLogger);

app.get('/openapi.json', (req, res) => {
  res.json(specification);
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specification));

app.use('/events', eventRoutes);
app.use('/volunteers', volunteerRoutes);
app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);

// Deve ser sempre o último middleware
app.use(errorHandler);

module.exports = app;
