import { createUploadHandler } from '@image2url/next';

export const config = {
  api: {
    bodyParser: false,
  },
};

// Configure the upload handler
const handler = createUploadHandler({
  // Add your Image2Url API key from environment variables
  apiKey: process.env.IMAGE2URL_API_KEY,
  
  // Enable CORS for browser uploads
  allowCors: true,
  allowedDomains: ['localhost:3000'],
  
  // Set upload size limit (5MB default)
  maxUploadSize: '5MB',
  
  // Request timeout (30 seconds)
  timeoutMs: 30000,
  
  // Optional: Custom headers
  headers: {
    'User-Agent': 'Image2Url-Example/1.0',
  },
  
  // Enable debug logging in development
  debug: process.env.NODE_ENV === 'development',
});

export default handler;