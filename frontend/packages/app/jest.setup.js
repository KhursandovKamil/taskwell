const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '.env') });

globalThis.CONFIG_ENVS = {
  BASE_API_URL: process.env.BASE_API_URL,
  WEBSOCKET_BASE_URL: process.env.WEBSOCKET_BASE_URL,
};

if (typeof globalThis.TextEncoder === 'undefined') {
  globalThis.TextEncoder = require('node:util').TextEncoder;
}
if (typeof globalThis.TextDecoder === 'undefined') {
  globalThis.TextDecoder = require('node:util').TextDecoder;
}

require('@testing-library/jest-dom');
