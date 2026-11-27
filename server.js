'use strict';

/**
 * Library Bookshelf Visualizer - web server
 *
 *   npm start   then open http://localhost:3001
 *
 * Serves the site from /public and the JSON API under /api.
 */

const express = require('express');
const config = require('./server/config');
const store = require('./server/store');

const storage = store.init(config);
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// Allow the pages to call the API when they're opened another way,
// e.g. with VS Code Live Server on port 5501.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

/* ------------------------------------------------------------------- API */

const api = express.Router();
const body = (req) => (req.body && typeof req.body === 'object' ? req.body : {});

api.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// One customer's record (merged from both databases). Unknown users get {}.
api.get('/state', (req, res) => {
  const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
  const record = userId ? store.getRecord(userId) : null;
  res.json(record ? store.publicRecord(record) : {});
});

// Every record, for the Saved records table.
api.get('/all-states', (req, res) => {
  res.json(store.getAllRecords());
});

// Save to the local database only (Save configuration, Alter).
api.post('/state', (req, res) => {
  const { userId, state } = body(req);
  res.json(store.saveLocal(userId, state));
});

// Save to both databases (Update, profile changes).
api.put('/state', (req, res) => {
  const { userId, state, previousUserId } = body(req);
  res.json(store.saveBoth(userId, state, { previousUserId }));
});

api.delete('/state', (req, res) => {
  const userId = typeof req.query.userId === 'string' ? req.query.userId : '';
  const found = store.deleteRecord(userId);
  res.json({ status: 'deleted', found });
});

api.post('/auth/login', (req, res) => {
  const { email, password } = body(req);
  res.json(store.login(email, password));
});

api.post('/auth/register', (req, res) => {
  res.status(201).json(store.register(body(req)));
});

api.use((req, res) => {
  res.status(404).json({ status: 'error', error: 'not_found', message: `No API route for ${req.method} ${req.originalUrl}` });
});

app.use('/api', api);

/* ---------------------------------------------------------------- website */

// Pages served by this server call the API on the same address.
app.get('/assets/js/config.js', (req, res) => {
  res.type('application/javascript').set('Cache-Control', 'no-store').send("window.APP_CONFIG = { apiBase: '' };\n");
});

// Only the public folder is served, so the databases and source files stay private.
app.use(express.static(config.PUBLIC_DIR, { extensions: ['html'] }));

/* ----------------------------------------------------------------- errors */

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof store.HttpError) {
    return res.status(err.status).json({ status: 'error', error: err.code, message: err.message });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ status: 'error', error: 'invalid_json', message: 'The request body is not valid JSON.' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ status: 'error', error: 'too_large', message: 'The request is too large.' });
  }
  console.error(err);
  return res.status(500).json({
    status: 'error',
    error: 'server_error',
    message: 'Something went wrong on the server. Check the terminal for details.',
  });
});

/* ------------------------------------------------------------------ start */

app.listen(config.PORT, (err) => {
  if (err) {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${config.PORT} is already in use. Close the other server, or start this one on another port:`);
      console.error('  PowerShell:  $env:PORT=3002; npm start');
      console.error('  Command Prompt:  set PORT=3002 && npm start');
      process.exit(1);
    }
    throw err;
  }

  console.log(`\nLibrary Bookshelf Visualizer is running at http://localhost:${config.PORT}\n`);
  console.log(`  Main database:   ${storage.main}`);
  if (storage.usingFallbackMain) {
    console.log(`                   (${storage.configuredMain} was not found, so this project's own copy is used)`);
  }
  console.log(`  Local database:  ${storage.local}`);
  if (storage.migration.removed.length) {
    console.log(`  Moved ${storage.migration.removed.length} custom field(s) from the main database into the local one.`);
  }
  console.log('\nPress Ctrl+C to stop.\n');
});
