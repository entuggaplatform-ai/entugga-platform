#!/usr/bin/env node
/**
 * Script to deploy CORS configuration to Firebase Storage bucket
 * Run: node deploy-cors.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const projectId = 'entugga-platform';
const bucketName = 'entugga-platform.firebasestorage.app';
const corsFile = path.join(__dirname, 'storage-cors.json');

console.log('🔧 Deploying CORS configuration to Firebase Storage...\n');

async function deployCors() {
  try {
    // Check if cors file exists
    if (!fs.existsSync(corsFile)) {
      console.error('❌ storage-cors.json not found');
      process.exit(1);
    }

    // Read CORS config
    const corsConfig = JSON.parse(fs.readFileSync(corsFile, 'utf8'));
    console.log('📋 CORS Configuration:', JSON.stringify(corsConfig, null, 2));

    // Check if gcloud is installed
    try {
      execSync('gcloud --version', { stdio: 'pipe' });
    } catch {
      console.log('⚠️  Google Cloud SDK not found.');
      console.log('\n📌 Please install gcloud CLI:');
      console.log('   https://cloud.google.com/sdk/docs/install');
      console.log('\n   Or run: npm install -g @google-cloud/storage');
      console.log('\n   Then execute: gsutil cors set storage-cors.json gs://' + bucketName);
      process.exit(1);
    }

    // Set project
    console.log('\n🔄 Setting project...');
    execSync(`gcloud config set project ${projectId}`, { stdio: 'inherit' });

    // Deploy CORS
    console.log('\n🔄 Deploying CORS configuration...');
    execSync(`gsutil cors set ${corsFile} gs://${bucketName}`, { stdio: 'inherit' });

    // Verify
    console.log('\n✅ Verifying CORS configuration...');
    const result = execSync(`gsutil cors get gs://${bucketName}`, { encoding: 'utf8' });
    console.log('📋 Applied CORS:', result);

    console.log('\n✅ CORS deployment complete!');
  } catch (error) {
    console.error('❌ Error deploying CORS:', error.message);
    process.exit(1);
  }
}

deployCors();
