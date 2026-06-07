#!/usr/bin/env node

// This script checks environment variables during build
console.log('=== Environment Variables Check ===');
console.log('VITE_API_URL:', process.env.VITE_API_URL || 'NOT SET');
console.log('VITE_COGNITO_USER_POOL_ID:', process.env.VITE_COGNITO_USER_POOL_ID || 'NOT SET');
console.log('VITE_COGNITO_CLIENT_ID:', process.env.VITE_COGNITO_CLIENT_ID || 'NOT SET');
console.log('===================================');

if (!process.env.VITE_API_URL) {
  console.error('❌ ERROR: VITE_API_URL is not set!');
  console.log('This should be set in Railway as a build-time environment variable.');
  process.exit(1);
}

console.log('✅ All required environment variables are set');
