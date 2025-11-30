import { uploadWithRetry } from '../upload';
import { Image2UrlError, asImage2UrlError } from '../../errors';

// Mock XMLHttpRequest
const mockXHR = {
  open: jest.fn(),
  setRequestHeader: jest.fn(),
  send: jest.fn(),
  abort: jest.fn(),
  upload: {
    addEventListener: jest.fn(),
  },
  readyState: 0,
  status: 0,
  responseText: '',
  onreadystatechange: null as ((event?: Event) => void) | null,
  onload: null as ((event?: Event) => void) | null,
  onerror: null as ((event?: Event) => void) | null,
  onabort: null as ((event?: Event) => void) | null,
};

(global as any).XMLHttpRequest = jest.fn(() => mockXHR);

describe('upload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    
    // Reset XHR mock
    mockXHR.readyState = 0;
    mockXHR.status = 0;
    mockXHR.responseText = '';
    mockXHR.onreadystatechange = null;
    mockXHR.onload = null;
    mockXHR.onerror = null;
    mockXHR.onabort = null;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const createMockFile = (name = 'test.jpg', type = 'image/jpeg', size = 1024): File => {
    const file = new File(['test'], name, { type });
    Object.defineProperty(file, 'size', { value: size });
    return file;
  };

  const createMockOptions = (overrides = {}) => ({
    endpoint: 'https://example.com/upload',
    headers: { 'Authorization': 'Bearer token' },
    uploadFieldName: 'file',
    limits: { allowedTypes: ['image/jpeg'] },
    optimization: {},
    retry: {
      attempts: 3,
      backoffMs: 100,
    },
    ...overrides,
  });

  const simulateSuccessfulResponse = (response: any) => {
    mockXHR.readyState = 4;
    mockXHR.status = 200;
    mockXHR.responseText = JSON.stringify(response);
    
    if (mockXHR.onreadystatechange) {
      mockXHR.onreadystatechange();
    }
    if (mockXHR.onload) {
      mockXHR.onload();
    }
  };

  const simulateErrorResponse = (status: number, response: any) => {
    mockXHR.readyState = 4;
    mockXHR.status = status;
    mockXHR.responseText = JSON.stringify(response);
    
    if (mockXHR.onreadystatechange) {
      mockXHR.onreadystatechange();
    }
    if (mockXHR.onload) {
      mockXHR.onload();
    }
  };

  const simulateNetworkError = () => {
    if (mockXHR.onerror) {
      mockXHR.onerror();
    }
  };

  describe('uploadWithRetry', () => {
    it('should upload file successfully', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      // Simulate successful response
      setTimeout(() => {
        simulateSuccessfulResponse(mockResponse);
      }, 0);

      const result = await uploadPromise;

      expect(mockXHR.open).toHaveBeenCalledWith('POST', options.endpoint, true);
      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('Authorization', 'Bearer token');
      expect(mockXHR.send).toHaveBeenCalled();
      expect(result).toEqual({ url: 'https://example.com/uploaded.jpg' });
    });

    it('should handle upload progress', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      const mockSignal = new AbortController().signal;
      const onProgress = jest.fn();

      let progressCallback: ((event: ProgressEvent) => void) | undefined;
      mockXHR.upload.addEventListener.mockImplementation((event: string, callback: any) => {
        if (event === 'progress') {
          progressCallback = callback;
        }
      });

      const uploadPromise = uploadWithRetry(file, options, mockSignal, onProgress);

      // Simulate progress
      setTimeout(() => {
        if (progressCallback) {
          const mockEvent = {
            lengthComputable: true,
            loaded: 50,
            total: 100,
          } as ProgressEvent;
          progressCallback(mockEvent);
        }
      }, 0);

      // Simulate successful response
      setTimeout(() => {
        simulateSuccessfulResponse(mockResponse);
      }, 10);

      await uploadPromise;

      expect(mockXHR.upload.addEventListener).toHaveBeenCalledWith('progress', expect.any(Function));
      expect(onProgress).toHaveBeenCalledWith(50); // 50%
    });

    it('should retry on network error', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      // First attempt: network error
      setTimeout(() => {
        simulateNetworkError();
      }, 0);

      // Second attempt: success
      setTimeout(() => {
        jest.advanceTimersByTime(100); // backoffMs
        simulateSuccessfulResponse(mockResponse);
      }, 50);

      const result = await uploadPromise;

      expect(mockXHR.open).toHaveBeenCalledTimes(2);
      expect(result).toEqual({ url: 'https://example.com/uploaded.jpg' });
    });

    it('should exhaust retries and throw error', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      // All attempts fail with network error
      for (let attempt = 0; attempt < options.retry.attempts; attempt++) {
        setTimeout(() => {
          simulateNetworkError();
          if (attempt < options.retry.attempts - 1) {
            jest.advanceTimersByTime(100 * Math.pow(2, attempt)); // Exponential backoff
          }
        }, attempt * 100);
      }

      await expect(uploadPromise).rejects.toThrowImage2UrlError('Retries exhausted', 'RETRY_EXHAUSTED');
    });

    it('should abort upload immediately', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const controller = new AbortController();

      const uploadPromise = uploadWithRetry(file, options, controller.signal);

      // Abort immediately
      setTimeout(() => {
        controller.abort();
      }, 0);

      await expect(uploadPromise).rejects.toThrowImage2UrlError('Upload aborted', 'ABORTED');
      expect(mockXHR.abort).toHaveBeenCalled();
    });

    it('should handle HTTP error responses', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockSignal = new AbortController().signal;
      const errorResponse = { message: 'Server error' };

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      setTimeout(() => {
        simulateErrorResponse(500, errorResponse);
      }, 0);

      await expect(uploadPromise).rejects.toThrowImage2UrlError('Upload failed with 500', 'SERVER_ERROR');
    });

    it('should handle malformed response', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      setTimeout(() => {
        mockXHR.readyState = 4;
        mockXHR.status = 200;
        mockXHR.responseText = 'invalid json';
        
        if (mockXHR.onreadystatechange) {
          mockXHR.onreadystatechange();
        }
        if (mockXHR.onload) {
          mockXHR.onload();
        }
      }, 0);

      await expect(uploadPromise).rejects.toThrowImage2UrlError('Failed to parse upload response', 'SERVER_ERROR');
    });

    it('should handle response without URL', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockSignal = new AbortController().signal;
      const responseWithoutUrl = { data: null };

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      setTimeout(() => {
        simulateSuccessfulResponse(responseWithoutUrl);
      }, 0);

      await expect(uploadPromise).rejects.toThrowImage2UrlError('Missing url in response', 'SERVER_ERROR');
    });

    it('should extract URL from different response formats', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockSignal = new AbortController().signal;

      // Test direct URL
      const response1 = { url: 'https://example.com/direct.jpg' };
      const uploadPromise1 = uploadWithRetry(file, options, mockSignal);
      setTimeout(() => simulateSuccessfulResponse(response1), 0);
      const result1 = await uploadPromise1;
      expect(result1.url).toBe('https://example.com/direct.jpg');

      // Reset XHR mock
      jest.clearAllMocks();

      // Test nested URL
      const response2 = { data: { url: 'https://example.com/nested.jpg' } };
      const uploadPromise2 = uploadWithRetry(file, options, mockSignal);
      setTimeout(() => simulateSuccessfulResponse(response2), 0);
      const result2 = await uploadPromise2;
      expect(result2.url).toBe('https://example.com/nested.jpg');

      // Reset XHR mock
      jest.clearAllMocks();

      // Test link field
      const response3 = { link: 'https://example.com/link.jpg' };
      const uploadPromise3 = uploadWithRetry(file, options, mockSignal);
      setTimeout(() => simulateSuccessfulResponse(response3), 0);
      const result3 = await uploadPromise3;
      expect(result3.url).toBe('https://example.com/link.jpg');
    });

    it('should respect retry configuration', async () => {
      const file = createMockFile();
      const options = createMockOptions({
        retry: {
          attempts: 5,
          backoffMs: 200,
        },
      });
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      let attemptCount = 0;
      // All attempts fail
      for (let attempt = 0; attempt < options.retry.attempts; attempt++) {
        setTimeout(() => {
          attemptCount++;
          simulateNetworkError();
          if (attempt < options.retry.attempts - 1) {
            jest.advanceTimersByTime(200 * Math.pow(2, attempt)); // Custom backoff
          }
        }, attempt * 100);
      }

      await expect(uploadPromise).rejects.toThrowImage2UrlError('Retries exhausted', 'RETRY_EXHAUSTED');
      expect(mockXHR.open).toHaveBeenCalledTimes(5); // Should match retry attempts
    });

    it('should handle missing progress callback', async () => {
      const file = createMockFile();
      const options = createMockOptions();
      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal); // No progress callback

      setTimeout(() => {
        simulateSuccessfulResponse(mockResponse);
      }, 0);

      const result = await uploadPromise;

      expect(result).toEqual({ url: 'https://example.com/uploaded.jpg' });
      // Should not throw error without progress callback
    });

    it('should handle custom headers', async () => {
      const file = createMockFile();
      const options = createMockOptions({
        headers: {
          'Authorization': 'Bearer token',
          'X-Custom-Header': 'custom-value',
          'User-Agent': 'TestApp/1.0',
        },
      });
      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      setTimeout(() => {
        simulateSuccessfulResponse(mockResponse);
      }, 0);

      await uploadPromise;

      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('Authorization', 'Bearer token');
      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('X-Custom-Header', 'custom-value');
      expect(mockXHR.setRequestHeader).toHaveBeenCalledWith('User-Agent', 'TestApp/1.0');
    });

    it('should handle empty headers', async () => {
      const file = createMockFile();
      const options = createMockOptions({ headers: {} });
      const mockResponse = { url: 'https://example.com/uploaded.jpg' };
      const mockSignal = new AbortController().signal;

      const uploadPromise = uploadWithRetry(file, options, mockSignal);

      setTimeout(() => {
        simulateSuccessfulResponse(mockResponse);
      }, 0);

      await uploadPromise;

      expect(mockXHR.setRequestHeader).not.toHaveBeenCalled();
    });
  });
});

// Custom matcher for Image2UrlError
expect.extend({
  toThrowImage2UrlError(received: any, message: string, code: string) {
    try {
      expect(received).toThrow();
    } catch {
      return {
        message: () => 'Expected function to throw',
        pass: false,
      };
    }

    try {
      received();
    } catch (error: any) {
      const isImage2UrlError = error instanceof Image2UrlError;
      const hasCorrectMessage = error.message === message;
      const hasCorrectCode = error.code === code;

      if (!isImage2UrlError) {
        return {
          message: () => `Expected error to be Image2UrlError, got ${error.constructor.name}`,
          pass: false,
        };
      }

      if (!hasCorrectMessage) {
        return {
          message: () => `Expected message "${message}", got "${error.message}"`,
          pass: false,
        };
      }

      if (!hasCorrectCode) {
        return {
          message: () => `Expected code "${code}", got "${error.code}"`,
          pass: false,
        };
      }

      return {
        message: () => `Expected function not to throw Image2UrlError with message "${message}" and code "${code}"`,
        pass: true,
      };
    }

    return {
      message: () => 'Unexpected error in matcher',
      pass: false,
    };
  },
});

declare global {
  namespace jest {
    interface Matchers<R> {
      toThrowImage2UrlError(message: string, code: string): R;
    }
  }
}
