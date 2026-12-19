'use strict';
const http = require('http');

let serviceLoaded = false;
let startupPromise = null;
const HEALTH_URL = 'http://127.0.0.1:43127/api/health';

function checkHealth(timeout = 1200) {
  return new Promise(resolve => {
    const req = http.get(HEALTH_URL, res => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(timeout, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function waitForHealth(maxAttempts = 30) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const poll = async () => {
      attempts += 1;
      if (await checkHealth()) return resolve();
      if (attempts >= maxAttempts) {
        return reject(new Error('The local database service did not become ready. Please restart Finance Manager.'));
      }
      setTimeout(poll, 250);
    };
    poll();
  });
}

function startLocalService() {
  if (startupPromise) return startupPromise;

  startupPromise = (async () => {
    // A background/tray instance may already own the port. Reuse it instead
    // of loading local-service.cjs and trying to bind the same port again.
    if (await checkHealth()) return;

    try {
      if (!serviceLoaded) {
        serviceLoaded = true;
        require('./local-service.cjs');
      }
    } catch (error) {
      // Another app instance may have won the bind race. Only continue if
      // the existing service is actually responding to its health endpoint.
      if (error && error.code !== 'EADDRINUSE') throw error;
    }

    await waitForHealth();
  })().catch(error => {
    startupPromise = null;
    throw error;
  });

  return startupPromise;
}

module.exports = { startLocalService };
