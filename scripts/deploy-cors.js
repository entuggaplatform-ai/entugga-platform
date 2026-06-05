#!/usr/bin/env node
/**
 * Script to deploy CORS configuration to Firebase Storage bucket
 * Run: node scripts/deploy-cors.js
 */

const { Storage } = require('@google-cloud/storage');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const projectId = 'entugga-f42d2';
const bucketName = 'entugga-f42d2.firebasestorage.app';
const corsFile = path.join(__dirname, '..', 'storage-cors.json');

async function makeRequest(url, options = {}, data = null) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const reqOptions = {
      hostname: url.replace(/^https?:\/\//, '').split('/')[0],
      path: '/' + url.replace(/^https?:\/\/[^\/]+\//, ''),
      method: options.method || 'GET',
      headers: options.headers || {},
    };

    const req = client.request(reqOptions, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: body }));
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function deployCorsViaApi() {
  console.log('🔧 Deploying CORS configuration to Firebase Storage via REST API...\n');

  try {
    if (!fs.existsSync(corsFile)) {
      console.error('❌ storage-cors.json not found');
      process.exit(1);
    }

    const corsConfig = JSON.parse(fs.readFileSync(corsFile, 'utf8'));
    console.log('📋 CORS Configuration:', JSON.stringify(corsConfig, null, 2));

    console.log('\n⚠️  REST API approach requires OAuth2 token.');
    console.log('\n📌 Quick Setup Options:');
    console.log('\n1. Using gsutil (recommended):');
    console.log('   pip install gsutil');
    console.log('   gsutil cors set storage-cors.json gs://' + bucketName);
    console.log('\n2. Manual via Firebase Console:');
    console.log('   - Go to https://console.firebase.google.com/');
    console.log('   - Select project entugga-f42d2');
    console.log('   - Storage > Settings tab');
    console.log('   - Edit CORS settings');
    console.log('\n3. Using Google Cloud Console:');
    console.log('   - Go to https://console.cloud.google.com/storage/');
    console.log('   - Select bucket ' + bucketName);
    console.log('   - Click "Edit CORS" button');
    console.log('   - Paste contents of storage-cors.json');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

deployCorsViaApi();
