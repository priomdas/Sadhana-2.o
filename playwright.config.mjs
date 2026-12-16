import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const chrome = process.platform === 'win32' && 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const testPort = process.env.SADHANA_TEST_PORT || '3218';
const baseURL = process.env.SADHANA_TEST_URL || 'http://127.0.0.1:'+testPort;
export default defineConfig({
  testDir:'./tests',testMatch:'**/*.spec.mjs',workers:2,
  use:{baseURL,locale:'en-US',timezoneId:'Asia/Dhaka',
    launchOptions:chrome&&existsSync(chrome)?{executablePath:chrome}:{}},
  webServer:process.env.SADHANA_TEST_URL?undefined:{command:'npm run start -- --hostname 127.0.0.1 --port '+testPort,url:baseURL,reuseExistingServer:false,timeout:30000},
});
