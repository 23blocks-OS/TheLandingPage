#!/usr/bin/env node

/**
 * 23blocks Deployment CLI
 * Deploy your landing page to 23blocks platform in seconds
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const archiver = require('archiver');
const FormData = require('form-data');
const https = require('https');
const http = require('http');

// Configuration
const CONFIG_FILE = path.join(process.cwd(), '.23blocks.config.json');
const DIST_FOLDER = path.join(process.cwd(), 'dist');
const DEFAULT_API_BASE = 'https://api.23blocks.com'; // Update when platform is live

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

// Helper to create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Promisified question
function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

// Log helpers
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✓ ${message}`, 'green');
}

function logError(message) {
  log(`✗ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ ${message}`, 'blue');
}

function logWarning(message) {
  log(`⚠ ${message}`, 'yellow');
}

// Load or create config
function loadConfig() {
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    } catch (error) {
      logWarning('Config file exists but is invalid. Creating new one.');
    }
  }
  return {};
}

// Save config
function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
  logSuccess('Configuration saved');
}

// Check if dist folder exists
function checkDistFolder() {
  if (!fs.existsSync(DIST_FOLDER)) {
    logError('dist folder not found!');
    logInfo('Please run "npm run build" first to create the dist folder.');
    process.exit(1);
  }

  const files = fs.readdirSync(DIST_FOLDER);
  if (files.length === 0) {
    logError('dist folder is empty!');
    logInfo('Please run "npm run build" first.');
    process.exit(1);
  }

  logSuccess('dist folder found');
}

// Create zip file from dist folder
function createZipFile() {
  return new Promise((resolve, reject) => {
    const zipPath = path.join(process.cwd(), 'deployment.zip');
    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      logSuccess(`Packaged ${archive.pointer()} bytes`);
      resolve(zipPath);
    });

    archive.on('error', reject);
    archive.on('warning', (err) => {
      if (err.code === 'ENOENT') {
        logWarning(err.message);
      } else {
        reject(err);
      }
    });

    archive.pipe(output);

    // Add all files from dist folder
    archive.directory(DIST_FOLDER, false);

    logInfo('Creating deployment package...');
    archive.finalize();
  });
}

// Authenticate with platform
function authenticate(apiBase, username, password) {
  return new Promise((resolve, reject) => {
    const url = new URL('/auth/login', apiBase);
    const protocol = url.protocol === 'https:' ? https : http;

    const postData = JSON.stringify({ username, password });

    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = protocol.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const response = JSON.parse(data);
            resolve(response.token);
          } catch (error) {
            reject(new Error('Invalid response from server'));
          }
        } else {
          try {
            const response = JSON.parse(data);
            reject(new Error(response.message || `Authentication failed: ${res.statusCode}`));
          } catch {
            reject(new Error(`Authentication failed: ${res.statusCode}`));
          }
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// Upload deployment
function uploadDeployment(apiBase, token, zipPath, projectName) {
  return new Promise((resolve, reject) => {
    const url = new URL('/deploy', apiBase);
    const protocol = url.protocol === 'https:' ? https : http;

    const form = new FormData();
    form.append('file', fs.createReadStream(zipPath));
    form.append('projectName', projectName || 'landing-page');

    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: {
        ...form.getHeaders(),
        'Authorization': `Bearer ${token}`
      }
    };

    const req = protocol.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          try {
            const response = JSON.parse(data);
            resolve(response);
          } catch (error) {
            reject(new Error('Invalid response from server'));
          }
        } else {
          try {
            const response = JSON.parse(data);
            reject(new Error(response.message || `Upload failed: ${res.statusCode}`));
          } catch {
            reject(new Error(`Upload failed: ${res.statusCode}`));
          }
        }
      });
    });

    req.on('error', reject);
    form.pipe(req);
  });
}

// Cleanup temporary files
function cleanup(zipPath) {
  try {
    if (fs.existsSync(zipPath)) {
      fs.unlinkSync(zipPath);
      logInfo('Cleaned up temporary files');
    }
  } catch (error) {
    logWarning('Could not clean up temporary files');
  }
}

// Main deployment flow
async function deploy() {
  console.log('\n');
  log('═══════════════════════════════════════════════════', 'cyan');
  log('  23blocks Deployment CLI', 'bright');
  log('  Deploy your landing page in seconds!', 'cyan');
  log('═══════════════════════════════════════════════════\n', 'cyan');

  let zipPath = null;

  try {
    // Step 1: Check dist folder
    checkDistFolder();

    // Step 2: Load config
    const config = loadConfig();

    // Step 3: Get API base URL
    let apiBase = config.apiBase;
    if (!apiBase) {
      log('\nFirst time setup!', 'bright');
      apiBase = await question(`Enter your 23blocks API URL [${DEFAULT_API_BASE}]: `);
      apiBase = apiBase.trim() || DEFAULT_API_BASE;
      config.apiBase = apiBase;
      saveConfig(config);
    }

    // Step 4: Get credentials
    log('\nAuthentication', 'bright');
    const username = await question('Username: ');

    // Hide password input (basic implementation)
    process.stdout.write('Password: ');
    const password = await new Promise((resolve) => {
      const stdin = process.stdin;
      stdin.resume();
      stdin.setRawMode(true);
      stdin.setEncoding('utf8');

      let password = '';
      stdin.on('data', (char) => {
        char = char.toString('utf8');

        switch (char) {
          case '\n':
          case '\r':
          case '\u0004':
            stdin.setRawMode(false);
            stdin.pause();
            console.log('');
            resolve(password);
            break;
          case '\u0003':
            process.exit();
            break;
          case '\u007f': // Backspace
            password = password.slice(0, -1);
            process.stdout.clearLine();
            process.stdout.cursorTo(0);
            process.stdout.write('Password: ' + '*'.repeat(password.length));
            break;
          default:
            password += char;
            process.stdout.write('*');
            break;
        }
      });
    });

    if (!username || !password) {
      logError('Username and password are required');
      process.exit(1);
    }

    // Step 5: Authenticate
    logInfo('Authenticating...');
    const token = await authenticate(apiBase, username, password);
    logSuccess('Authenticated successfully!');

    // Step 6: Get project name (optional)
    const projectName = await question('\nProject name (optional): ');

    // Step 7: Create deployment package
    zipPath = await createZipFile();

    // Step 8: Upload
    logInfo('Uploading to 23blocks platform...');
    const response = await uploadDeployment(apiBase, token, zipPath, projectName);

    // Step 9: Success!
    console.log('\n');
    log('═══════════════════════════════════════════════════', 'green');
    log('  🎉 Deployment Successful!', 'bright');
    log('═══════════════════════════════════════════════════', 'green');
    console.log('\n');
    log(`Your site is live at:`, 'bright');
    log(`  ${response.url}`, 'cyan');
    console.log('\n');

    if (response.message) {
      logInfo(response.message);
    }

  } catch (error) {
    console.log('\n');
    logError(`Deployment failed: ${error.message}`);
    console.log('\n');

    if (error.message.includes('Authentication failed') || error.message.includes('ECONNREFUSED')) {
      logInfo('Make sure:');
      logInfo('  1. Your username and password are correct');
      logInfo('  2. The API URL is correct');
      logInfo('  3. The 23blocks platform is running');
    }

    process.exit(1);
  } finally {
    // Cleanup
    if (zipPath) {
      cleanup(zipPath);
    }
    rl.close();
  }
}

// Handle SIGINT (Ctrl+C)
process.on('SIGINT', () => {
  console.log('\n');
  logWarning('Deployment cancelled');
  process.exit(0);
});

// Run deployment
if (require.main === module) {
  deploy();
}

module.exports = { deploy };
