#!/usr/bin/env node

/**
 * Release script for Image2Url SDK
 * This script helps with the release process including:
 * - Building packages
 * - Running tests
 * - Publishing to NPM
 * - Creating GitHub releases
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function runCommand(command, description) {
  log(`\n🔧 ${description}...`, 'blue');
  try {
    execSync(command, { stdio: 'inherit' });
    log(`✅ ${description} completed!`, 'green');
  } catch (error) {
    log(`❌ ${description} failed!`, 'red');
    process.exit(1);
  }
}

function checkPreconditions() {
  log('\n🔍 Checking preconditions...', 'yellow');

  // Check if we're on main branch
  const currentBranch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
  if (currentBranch !== 'main') {
    log('❌ Not on main branch. Please switch to main branch first.', 'red');
    process.exit(1);
  }
  log('✅ On main branch', 'green');

  // Check if working directory is clean
  const status = execSync('git status --porcelain', { encoding: 'utf8' });
  if (status.trim()) {
    log('❌ Working directory is not clean. Please commit or stash changes first.', 'red');
    process.exit(1);
  }
  log('✅ Working directory is clean', 'green');

  // Check if logged into NPM
  try {
    execSync('npm whoami', { stdio: 'pipe' });
    log('✅ Logged into NPM', 'green');
  } catch {
    log('❌ Not logged into NPM. Please run `npm login` first.', 'red');
    process.exit(1);
  }

  // Check if packages have proper versions
  const packages = ['packages/react', 'packages/next'];
  for (const pkg of packages) {
    const packageJson = JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8'));
    if (!packageJson.version || packageJson.version.includes('0.0.0')) {
      log(`❌ Package ${packageJson.name} has invalid version: ${packageJson.version}`, 'red');
      process.exit(1);
    }
    log(`✅ Package ${packageJson.name} version: ${packageJson.version}`, 'green');
  }
}

function main() {
  log('🚀 Starting Image2Url SDK Release Process', 'blue');
  log('=====================================', 'blue');

  try {
    // Step 1: Check preconditions
    checkPreconditions();

    // Step 2: Install dependencies
    runCommand('npm ci', 'Installing dependencies');

    // Step 3: Run tests
    runCommand('npm test', 'Running tests');

    // Step 4: Lint code
    runCommand('npm run lint', 'Linting code');

    // Step 5: Type check
    runCommand('npm run type-check', 'Type checking');

    // Step 6: Build packages
    runCommand('npm run build:packages', 'Building packages');

    // Step 7: Create changeset (if needed)
    const changesets = fs.readdirSync('.changeset').filter(file => file.endsWith('.md'));
    if (changesets.length === 0) {
      log('\n📝 No changesets found. Creating a new changeset...', 'yellow');
      runCommand('npm run changeset', 'Creating changeset');
      log('\n⚠️  Please edit the changeset file and run this script again.', 'yellow');
      process.exit(0);
    }

    // Step 8: Version packages
    runCommand('npm run version', 'Versioning packages');

    // Step 9: Publish packages
    runCommand('npm run release', 'Publishing packages');

    // Step 10: Push to GitHub
    runCommand('git push --follow-tags', 'Pushing to GitHub');

    log('\n🎉 Release completed successfully!', 'green');
    log('📦 Packages are now available on NPM', 'green');
    log('🔗 GitHub release created', 'green');
    log('\nNext steps:', 'yellow');
    log('1. Check NPM packages: https://www.npmjs.com/search?q=%40image2url', 'blue');
    log('2. View GitHub releases: https://github.com/your-username/image2url-sdk/releases', 'blue');
    log('3. Update documentation if needed', 'blue');

  } catch (error) {
    log(`\n💥 Release failed: ${error.message}`, 'red');
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main, checkPreconditions, runCommand };