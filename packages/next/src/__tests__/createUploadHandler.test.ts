import { createUploadHandler, UploadError } from '../index';
import { NextRequest, NextResponse } from 'next/server';

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('createUploadHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const createMockRequest = (overrides = {}) => {
    const defaultRequest = {
      method: 'POST',
      headers: new Headers(),
      formData: jest.fn(),
    } as any;

    // Add origin header
    defaultRequest.headers.set('origin', 'https://example.com');

    const mockRequest = { ...defaultRequest, ...overrides };
    return mockRequest as NextRequest;
  };

  const createMockFormData = (file?: File) => {
    const formData = new FormData();
    if (file) {
      formData.set('file', file);
    }
    return formData;
  };

  const createMockFile = (name = 'test.jpg', type = 'image/jpeg', size = 1024): File => {
    return new File(['test'], name, { type });
  };

  describe('Basic functionality', () => {
    it('should handle successful upload', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/upload'),
        expect.objectContaining({
          method: 'POST',
          body: mockFormData,
        })
      );

      expect(result).toBeInstanceOf(NextResponse);
      
      const resultData = await result.json();
      expect(resultData).toEqual({
        url: 'https://example.com/uploaded.jpg',
        upstream: mockResponse,
      });
    });

    it('should handle OPTIONS request with CORS', async () => {
      const mockRequest = createMockRequest({ method: 'OPTIONS' });

      const handler = createUploadHandler({ allowCors: true });
      const result = await handler(mockRequest);

      expect(result.status).toBe(204);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should reject non-POST requests', async () => {
      const mockRequest = createMockRequest({ method: 'GET' });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(405);
      
      const resultData = await result.json();
      expect(resultData).toEqual({
        error: 'METHOD_NOT_ALLOWED',
      });
    });
  });

  describe('File validation', () => {
    it('should reject missing file', async () => {
      const mockFormData = createMockFormData(); // No file
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(400);
      
      const resultData = await result.json();
      expect(resultData).toEqual({
        error: 'VALIDATION_FAILED',
        message: 'File is required',
      });
    });

    it('should reject non-image files', async () => {
      const mockFile = createMockFile('test.txt', 'text/plain');
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(415);
      
      const resultData = await result.json();
      expect(resultData).toEqual({
        error: 'TYPE_NOT_ALLOWED',
        message: 'Only image uploads are allowed',
      });
    });

    it('should reject oversized files', async () => {
      const mockFile = createMockFile('test.jpg', 'image/jpeg', 10 * 1024 * 1024); // 10MB
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const handler = createUploadHandler({ maxUploadSize: '5MB' });
      const result = await handler(mockRequest);

      expect(result.status).toBe(413);
      
      const resultData = await result.json();
      expect(resultData).toEqual({
        error: 'SIZE_EXCEEDED',
        message: 'File is too large',
      });
    });

    it('should accept files within size limit', async () => {
      const mockFile = createMockFile('test.jpg', 'image/jpeg', 1024); // 1KB
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler({ maxUploadSize: '5MB' });
      const result = await handler(mockRequest);

      expect(result.status).toBe(200);
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('CORS handling', () => {
    it('should handle CORS with allowCors enabled', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler({
        allowCors: true,
        allowedDomains: ['example.com'],
      });
      const result = await handler(mockRequest);

      expect(result.headers.get('Access-Control-Allow-Origin')).toBe('https://example.com');
      expect(result.headers.get('Access-Control-Allow-Methods')).toBe('POST,OPTIONS');
      expect(result.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type,Authorization,X-Requested-With');
    });

    it('should reject unauthorized domains', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });
      mockRequest.headers.set('origin', 'https://malicious.com');

      const handler = createUploadHandler({
        allowCors: true,
        allowedDomains: ['example.com'],
      });
      const result = await handler(mockRequest);

      expect(result.status).toBe(403);
      
      const resultData = await result.json();
      expect(resultData.error).toBe('FORBIDDEN');
    });

    it('should allow wildcard origin when no domains specified', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler({ allowCors: true });
      const result = await handler(mockRequest);

      expect(result.headers.get('Access-Control-Allow-Origin')).toBe('*');
    });

    it('should handle requests without origin header', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });
      mockRequest.headers.delete('origin');

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler({ allowCors: true });
      const result = await handler(mockRequest);

      expect(result.status).toBe(200);
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('Authentication', () => {
    it('should handle custom authentication', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });
      mockRequest.headers.set('authorization', 'Bearer valid-token');

      const mockAuth = jest.fn().mockResolvedValue(undefined);
      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler({ auth: mockAuth });
      const result = await handler(mockRequest);

      expect(mockAuth).toHaveBeenCalledWith(mockRequest);
      expect(result.status).toBe(200);
    });

    it('should reject when authentication fails', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockAuth = jest.fn().mockRejectedValue(new Error('Unauthorized'));
      const handler = createUploadHandler({ auth: mockAuth });
      const result = await handler(mockRequest);

      expect(result.status).toBe(500);
      
      const resultData = await result.json();
      expect(resultData.error).toBe('SERVER_ERROR');
      expect(resultData.message).toBe('Unauthorized');
    });

    it('should include API key in headers when provided', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler({ apiKey: 'test-api-key' });
      await handler(mockRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'x-api-key': 'test-api-key',
          }),
        })
      );
    });
  });

  describe('Error handling', () => {
    it('should handle upstream server errors', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: jest.fn().mockResolvedValue({ message: 'Internal server error' }),
      });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(500);
      
      const resultData = await result.json();
      expect(resultData).toEqual({
        error: 'SERVER_ERROR',
        message: 'Internal server error',
      });
    });

    it('should handle network errors', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      mockFetch.mockRejectedValue(new Error('Network error'));

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(500);
      
      const resultData = await result.json();
      expect(resultData.error).toBe('SERVER_ERROR');
    });

    it('should handle malformed JSON response', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: jest.fn().mockRejectedValue(new Error('Invalid JSON')),
      });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(500);
      
      const resultData = await result.json();
      expect(resultData.error).toBe('SERVER_ERROR');
      expect(resultData.message).toBe('Upstream error 500');
    });

    it('should handle response without URL', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ data: null }),
      });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(502);
      
      const resultData = await result.json();
      expect(resultData.error).toBe('SERVER_ERROR');
      expect(resultData.message).toBe('Missing url in upstream response');
    });
  });

  describe('Configuration options', () => {
    it('should use custom upload URL', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const customUploadUrl = 'https://custom-upload-service.com/upload';
      const handler = createUploadHandler({ uploadUrl: customUploadUrl });
      await handler(mockRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        customUploadUrl,
        expect.any(Object)
      );
    });

    it('should include custom headers', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const customHeaders = {
        'User-Agent': 'TestApp/1.0',
        'X-Custom-Header': 'custom-value',
      };

      const handler = createUploadHandler({
        apiKey: 'test-key',
        headers: customHeaders,
      });
      await handler(mockRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'x-api-key': 'test-key',
            'User-Agent': 'TestApp/1.0',
            'X-Custom-Header': 'custom-value',
          }),
        })
      );
    });

    it('should handle timeout with AbortSignal', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      // Mock AbortSignal.timeout for older Node.js versions
      const mockController = new AbortController();
      const mockSignal = mockController.signal;
      (global as any).AbortSignal = {
        timeout: jest.fn().mockReturnValue(mockSignal),
      };

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler({ timeoutMs: 5000 });
      await handler(mockRequest);

      expect((global as any).AbortSignal.timeout).toHaveBeenCalledWith(5000);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          signal: mockSignal,
        })
      );
    });

    it('should handle debug mode', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      const handler = createUploadHandler({ debug: true });
      const result = await handler(mockRequest);

      expect(consoleSpy).not.toHaveBeenCalled(); // No errors in debug mode

      consoleSpy.mockRestore();
    });

    it('should log errors when debug mode is enabled', async () => {
      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      mockFetch.mockRejectedValue(new Error('Test error'));

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      const handler = createUploadHandler({ debug: true });
      const result = await handler(mockRequest);

      expect(consoleSpy).toHaveBeenCalledWith(
        '[image2url] upload failed',
        expect.any(UploadError)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Environment variables', () => {
    beforeEach(() => {
      // Clear environment variables
      delete process.env.IMAGE2URL_UPLOAD_URL;
      delete process.env.IMAGE2URL_BASE_URL;
      delete process.env.IMAGE2URL_UPLOAD_PATH;
      delete process.env.IMAGE2URL_MAX_BYTES;
    });

    afterAll(() => {
      // Restore environment variables
      delete process.env.IMAGE2URL_UPLOAD_URL;
      delete process.env.IMAGE2URL_BASE_URL;
      delete process.env.IMAGE2URL_UPLOAD_PATH;
      delete process.env.IMAGE2URL_MAX_BYTES;
    });

    it('should use environment variables for upload URL', async () => {
      process.env.IMAGE2URL_UPLOAD_URL = 'https://env-service.com/upload';

      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler();
      await handler(mockRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        'https://env-service.com/upload',
        expect.any(Object)
      );
    });

    it('should construct upload URL from base URL and path', async () => {
      process.env.IMAGE2URL_BASE_URL = 'https://base-service.com';
      process.env.IMAGE2URL_UPLOAD_PATH = '/custom/upload';

      const mockFile = createMockFile();
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue(mockResponse),
      });

      const handler = createUploadHandler();
      await handler(mockRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        'https://base-service.com/custom/upload',
        expect.any(Object)
      );
    });

    it('should use max bytes from environment variable', async () => {
      process.env.IMAGE2URL_MAX_BYTES = '2097152'; // 2MB

      const mockFile = createMockFile('test.jpg', 'image/jpeg', 3 * 1024 * 1024); // 3MB
      const mockFormData = createMockFormData(mockFile);
      const mockRequest = createMockRequest({
        formData: jest.fn().mockResolvedValue(mockFormData),
      });

      const handler = createUploadHandler();
      const result = await handler(mockRequest);

      expect(result.status).toBe(413);
      
      const resultData = await result.json();
      expect(resultData.error).toBe('SIZE_EXCEEDED');
    });
  });
});