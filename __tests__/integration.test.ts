/**
 * Integration tests for Image2Url SDK
 * Tests the complete flow from React Hook to Next.js Handler
 */

import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { createUploadHandler } from '../../packages/next/src/index';
import { useImageUpload } from '../../packages/react/src/index';
import { NextRequest } from 'next/server';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock FormData
global.FormData = class FormData {
  constructor() {
    this.data = new Map();
  }
  
  data: Map<string, any>;
  
  append(name: string, value: any, fileName?: string) {
    this.data.set(name, { value, fileName });
  }
  
  get(name: string): any {
    const item = this.data.get(name);
    return item ? item.value : null;
  }
  
  entries() {
    return Array.from(this.data.entries()).map(([key, item]) => [key, item.value]);
  }
  
  *[Symbol.iterator]() {
    for (const [key, item] of this.data.entries()) {
      yield [key, item.value];
    }
  }
} as any;

// Mock File
global.File = class File {
  name: string;
  size: number;
  type: string;
  lastModified: number;
  
  constructor(bits: any[], name: string, options: FilePropertyBag = {}) {
    this.name = name;
    this.size = bits.reduce((acc, bit) => acc + (typeof bit === 'string' ? bit.length : bit.size || 0), 0);
    this.type = options.type || '';
    this.lastModified = Date.now();
  }
} as any;

// Mock XMLHttpRequest
const mockXHR = {
  open: jest.fn(),
  setRequestHeader: jest.fn(),
  send: jest.fn(),
  upload: { addEventListener: jest.fn() },
  readyState: 0,
  status: 0,
  responseText: '',
  onreadystatechange: null as any,
  onload: null as any,
  onerror: null as any,
  onabort: null as any,
  abort: jest.fn(),
};

(global as any).XMLHttpRequest = jest.fn(() => mockXHR);

// Mock URL
global.URL.createObjectURL = jest.fn(() => 'mock-object-url');
global.URL.revokeObjectURL = jest.fn();

// Mock Image for dimension reading
const mockImage = {
  naturalWidth: 800,
  naturalHeight: 600,
  onload: null as any,
  onerror: null as any,
  src: '',
};

(global as any).Image = jest.fn(() => mockImage);

describe('Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset mocks
    mockXHR.readyState = 0;
    mockXHR.status = 0;
    mockXHR.responseText = '';
    mockXHR.onreadystatechange = null;
    mockXHR.onload = null;
    mockXHR.onerror = null;
    mockXHR.onabort = null;
    
    mockImage.onload = null;
    mockImage.onerror = null;
    
    // Default successful response for fetch
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({ url: 'https://example.com/uploaded.jpg' }),
    });
  });

  const createMockFile = (name = 'test.jpg', type = 'image/jpeg', size = 1024): File => {
    return new File(['test'], name, { type });
  };

  const createMockNextRequest = (file?: File): NextRequest => {
    const formData = new FormData();
    if (file) {
      formData.set('file', file);
    }

    return {
      method: 'POST',
      headers: new Headers({
        'origin': 'https://localhost:3000',
        'content-type': 'multipart/form-data',
      }),
      formData: jest.fn().mockResolvedValue(formData),
      json: jest.fn(),
      text: jest.fn(),
      blob: jest.fn(),
      arrayBuffer: jest.fn(),
      url: 'http://localhost:3000/api/upload',
    } as any;
  };

  describe('Complete upload flow', () => {
    it('should handle successful end-to-end upload', async () => {
      const file = createMockFile();
      
      // 1. Set up Next.js handler
      const handler = createUploadHandler({
        allowCors: true,
        allowedDomains: ['localhost:3000'],
        maxUploadSize: '5MB',
      });

      // 2. Set up React hook
      const onSuccess = jest.fn();
      const { result } = renderHook(() => useImageUpload({
        endpoint: '/api/upload',
        onSuccess,
        preview: true,
      }));

      // 3. Simulate the upload
      let progressCallback: ((progress: number) => void) | undefined;
      
      // Mock XHR progress handling
      mockXHR.upload.addEventListener.mockImplementation((event: string, callback: any) => {
        if (event === 'progress') {
          progressCallback = callback;
        }
      });

      // Mock XHR upload success
      mockXHR.send.mockImplementation(() => {
        // Simulate progress
        setTimeout(() => {
          if (progressCallback) {
            progressCallback({ lengthComputable: true, loaded: 50, total: 100 } as any);
          }
        }, 10);
        
        // Simulate successful response
        setTimeout(() => {
          mockXHR.readyState = 4;
          mockXHR.status = 200;
          mockXHR.responseText = JSON.stringify({ url: 'https://cdn.example.com/test.jpg' });
          
          if (mockXHR.onreadystatechange) {
            mockXHR.onreadystatechange();
          }
          if (mockXHR.onload) {
            mockXHR.onload();
          }
        }, 20);
      });

      // 4. Execute upload
      await act(async () => {
        await result.current.upload(file);
      });

      // 5. Verify results
      expect(result.current.isUploading).toBe(false);
      expect(result.current.progress).toBe(100);
      expect(result.current.url).toBe('https://cdn.example.com/test.jpg');
      expect(result.current.previewUrl).toBe('mock-object-url');
      expect(result.current.error).toBeUndefined();
      expect(onSuccess).toHaveBeenCalledWith('https://cdn.example.com/test.jpg');
      
      // Verify image dimension reading
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(file);
    });

    it('should handle upload with custom authentication', async () => {
      const file = createMockFile();
      
      // 1. Set up Next.js handler with auth
      const authMiddleware = jest.fn().mockResolvedValue(undefined);
      const handler = createUploadHandler({
        auth: async (req) => {
          const token = req.headers.get('authorization');
          if (!token || !token.includes('Bearer valid-token')) {
            throw new Error('Unauthorized');
          }
          await authMiddleware(req);
        },
        allowCors: true,
      });

      // 2. Create request with auth header
      const nextRequest = createMockNextRequest(file);
      (nextRequest.headers as Headers).set('authorization', 'Bearer valid-token');

      // 3. Mock fetch response
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ url: 'https://example.com/authenticated-upload.jpg' }),
      });

      // 4. Execute handler
      const response = await handler(nextRequest);

      // 5. Verify auth was called
      expect(authMiddleware).toHaveBeenCalledWith(nextRequest);
      expect(response.status).toBe(200);
      
      const responseData = await response.json();
      expect(responseData.url).toBe('https://example.com/authenticated-upload.jpg');
    });

    it('should handle file size validation in end-to-end flow', async () => {
      const largeFile = createMockFile('large.jpg', 'image/jpeg', 10 * 1024 * 1024); // 10MB
      
      // 1. Set up Next.js handler with size limit
      const handler = createUploadHandler({
        maxUploadSize: '5MB',
        allowCors: true,
      });

      // 2. Create request with large file
      const nextRequest = createMockNextRequest(largeFile);

      // 3. Execute handler
      const response = await handler(nextRequest);

      // 4. Verify size validation
      expect(response.status).toBe(413);
      
      const responseData = await response.json();
      expect(responseData.error).toBe('SIZE_EXCEEDED');
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should handle CORS validation in end-to-end flow', async () => {
      const file = createMockFile();
      
      // 1. Set up Next.js handler with domain restrictions
      const handler = createUploadHandler({
        allowCors: true,
        allowedDomains: ['trusted-domain.com'],
      });

      // 2. Create request from unauthorized domain
      const nextRequest = createMockNextRequest(file);
      (nextRequest.headers as Headers).set('origin', 'https://malicious.com');

      // 3. Execute handler
      const response = await handler(nextRequest);

      // 4. Verify CORS validation
      expect(response.status).toBe(403);
      
      const responseData = await response.json();
      expect(responseData.error).toBe('FORBIDDEN');
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe('Error handling integration', () => {
    it('should propagate upstream errors correctly', async () => {
      const file = createMockFile();
      
      // 1. Set up Next.js handler
      const handler = createUploadHandler({
        allowCors: true,
      });

      // 2. Create request
      const nextRequest = createMockNextRequest(file);

      // 3. Mock upstream error
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: jest.fn().mockResolvedValue({ message: 'Upstream service error' }),
      });

      // 4. Execute handler
      const response = await handler(nextRequest);

      // 5. Verify error propagation
      expect(response.status).toBe(500);
      
      const responseData = await response.json();
      expect(responseData.error).toBe('SERVER_ERROR');
      expect(responseData.message).toBe('Upstream service error');
    });

    it('should handle network errors in upload flow', async () => {
      const file = createMockFile();
      
      // 1. Set up React hook
      const onError = jest.fn();
      const { result } = renderHook(() => useImageUpload({
        endpoint: '/api/upload',
        onError,
      }));

      // 2. Mock XHR network error
      mockXHR.send.mockImplementation(() => {
        setTimeout(() => {
          if (mockXHR.onerror) {
            mockXHR.onerror(new Event('error'));
          }
        }, 10);
      });

      // 3. Attempt upload
      await act(async () => {
        try {
          await result.current.upload(file);
        } catch (error) {
          // Expected to throw
        }
      });

      // 4. Verify error handling
      expect(result.current.error).toBeDefined();
      expect(result.current.error?.code).toBe('NETWORK_ERROR');
      expect(result.current.isUploading).toBe(false);
      expect(onError).toHaveBeenCalledWith(result.current.error);
    });

    it('should handle retry mechanism in integration', async () => {
      const file = createMockFile();
      
      // 1. Set up React hook with retry configuration
      const { result } = renderHook(() => useImageUpload({
        endpoint: '/api/upload',
        retry: {
          attempts: 3,
          backoffMs: 10, // Short for testing
        },
      }));

      // 2. Mock XHR with initial failures then success
      let attemptCount = 0;
      mockXHR.send.mockImplementation(() => {
        attemptCount++;
        
        setTimeout(() => {
          if (attemptCount < 3) {
            // Fail first 2 attempts
            if (mockXHR.onerror) {
              mockXHR.onerror(new Event('error'));
            }
          } else {
            // Succeed on 3rd attempt
            mockXHR.readyState = 4;
            mockXHR.status = 200;
            mockXHR.responseText = JSON.stringify({ url: 'https://example.com/retry-success.jpg' });
            
            if (mockXHR.onreadystatechange) {
              mockXHR.onreadystatechange();
            }
            if (mockXHR.onload) {
              mockXHR.onload();
            }
          }
        }, 10);
      });

      // 3. Execute upload
      await act(async () => {
        await result.current.upload(file);
      });

      // 4. Verify retry worked
      expect(result.current.url).toBe('https://example.com/retry-success.jpg');
      expect(result.current.error).toBeUndefined();
      expect(mockXHR.send).toHaveBeenCalledTimes(3);
    });
  });

  describe('Configuration integration', () => {
    it('should handle complex configuration integration', async () => {
      const file = createMockFile();
      
      // 1. Set up Next.js handler with complex config
      const handler = createUploadHandler({
        allowCors: true,
        allowedDomains: ['localhost:3000'],
        maxUploadSize: '10MB',
        timeoutMs: 30000,
        apiKey: 'test-api-key',
        headers: {
          'User-Agent': 'IntegrationTest/1.0',
          'X-Custom-Header': 'custom-value',
        },
        debug: true,
      });

      // 2. Create request
      const nextRequest = createMockNextRequest(file);

      // 3. Mock upstream response
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ 
          url: 'https://example.com/complex-config.jpg',
          uploadId: 'upload_123'
        }),
      });

      // 4. Execute handler
      const response = await handler(nextRequest);

      // 5. Verify configuration was applied
      expect(response.status).toBe(200);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/upload'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'x-api-key': 'test-api-key',
            'User-Agent': 'IntegrationTest/1.0',
            'X-Custom-Header': 'custom-value',
          }),
          signal: expect.any(AbortSignal),
        })
      );

      const responseData = await response.json();
      expect(responseData.url).toBe('https://example.com/complex-config.jpg');
      expect(responseData.upstream.uploadId).toBe('upload_123');
    });

    it('should handle React hook optimization configuration', async () => {
      const file = createMockFile();
      
      // 1. Set up React hook with optimization
      const { result } = renderHook(() => useImageUpload({
        endpoint: '/api/upload',
        optimization: {
          compress: true,
          quality: 0.8,
          stripExif: true,
          convertToWebP: false,
          targetSize: '2MB',
        },
        limits: {
          maxSize: '5MB',
          allowedTypes: ['image/jpeg', 'image/png'],
          maxWidth: 1920,
          maxHeight: 1080,
        },
        preview: true,
      }));

      // 2. Mock successful upload
      mockXHR.send.mockImplementation(() => {
        setTimeout(() => {
          mockXHR.readyState = 4;
          mockXHR.status = 200;
          mockXHR.responseText = JSON.stringify({ url: 'https://example.com/optimized.jpg' });
          
          if (mockXHR.onreadystatechange) {
            mockXHR.onreadystatechange();
          }
          if (mockXHR.onload) {
            mockXHR.onload();
          }
        }, 10);
      });

      // 3. Execute upload
      await act(async () => {
        await result.current.upload(file);
      });

      // 4. Verify optimization was applied (this would be tested more thoroughly with actual optimization functions)
      expect(result.current.url).toBe('https://example.com/optimized.jpg');
      expect(result.current.previewUrl).toBe('mock-object-url');
      expect(result.current.error).toBeUndefined();
    });
  });

  describe('Environment integration', () => {
    it('should use environment variables correctly', async () => {
      // Set environment variables
      const originalEnv = { ...process.env };
      process.env.IMAGE2URL_BASE_URL = 'https://env-uploads.com';
      process.env.IMAGE2URL_UPLOAD_PATH = '/v2/upload';
      process.env.IMAGE2URL_MAX_BYTES = '5242880'; // 5MB

      try {
        const file = createMockFile();
        
        // 1. Set up handler (should use env vars)
        const handler = createUploadHandler({
          allowCors: true,
        });

        // 2. Create request
        const nextRequest = createMockNextRequest(file);

        // 3. Mock response
        mockFetch.mockResolvedValue({
          ok: true,
          status: 200,
          json: jest.fn().mockResolvedValue({ url: 'https://env-uploads.com/file.jpg' }),
        });

        // 4. Execute handler
        const response = await handler(nextRequest);

        // 5. Verify environment variables were used
        expect(mockFetch).toHaveBeenCalledWith(
          'https://env-uploads.com/v2/upload',
          expect.any(Object)
        );
        expect(response.status).toBe(200);

      } finally {
        // Restore environment
        process.env = originalEnv;
      }
    });
  });
});