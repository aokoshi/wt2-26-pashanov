const path = require('path');
const express = require('express');
const logger = require('./middlewares/logger');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const pagesRoutes = require('./routes/pages.routes');
const teamsRoutes = require('./routes/teams.routes');
const calculatorRoutes = require('./routes/calculator.routes');
const apiRoutes = require('./routes/api.routes');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.locals.student = {
  name: process.env.STUDENT_NAME || 'Yelnur Pashanov',
  id: process.env.STUDENT_ID || '250574',
  variant: 26,
  domain: 'Pokémon Team Builder',
};

// 1. Parsers and static (index: false prevents serving public/index.html on GET /)
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// 2. Logger
app.use(logger);

// 3. Routes
app.use('/', pagesRoutes);
app.use('/teams', teamsRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', require('./routes/a3.routes'));
app.use('/api', apiRoutes);

// 4. Not found
app.use(notFound);

// 5. Error handler (last, 4 parameters)
app.use(errorHandler);

module.exports = app;
