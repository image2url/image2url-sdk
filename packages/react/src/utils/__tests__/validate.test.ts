import { validateFile, readImageDimensions, DEFAULT_ALLOWED_TYPES } from '../validate';
import { Image2UrlError } from '../../errors';

// Mock Image constructor
const mockImage = {
  naturalWidth: 800,
  naturalHeight: 600,
  onload: null as ((event?: Event) => void) | null,
  onerror: null as ((event?: Event) => void) | null,
  src: '',
};

(global as any).Image = jest.fn(() => mockImage);
(global.URL.createObjectURL = jest.fn(() => 'mock-url'));
(global.URL.revokeObjectURL = jest.fn());

describe('validate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockImage.onload = null;
    mockImage.onerror = null;
  });

  const createMockFile = (name = 'test.jpg', type = 'image/jpeg', size = 1024): File => {
    const file = new File(['test'], name, { type });
    Object.defineProperty(file, 'size', { value: size });
    return file;
  };

  describe('validateFile', () => {
    it('should validate file successfully with no limits', async () => {
      const file = createMockFile();
      
      const result = await validateFile(file, {});

      expect(result).toEqual({ width: 800, height: 600 });
    });

    it('should validate file type successfully', async () => {
      const file = createMockFile('test.png', 'image/png');
      
      const result = await validateFile(file, {
        allowedTypes: ['image/png', 'image/jpeg']
      });

      expect(result).toEqual({ width: 800, height: 600 });
    });

    it('should reject unsupported file type', async () => {
      const file = createMockFile('test.gif', 'image/gif');
      
      await expect(validateFile(file, {
        allowedTypes: ['image/png', 'image/jpeg']
      })).rejects.toThrowImage2UrlError('File type not allowed', 'TYPE_NOT_ALLOWED');
    });

    it('should reject file size too large', async () => {
      const file = createMockFile('test.jpg', 'image/jpeg', 10 * 1024 * 1024); // 10MB
      
      await expect(validateFile(file, {
        maxSize: '5MB'
      })).rejects.toThrowImage2UrlError('File size exceeds limit', 'SIZE_EXCEEDED');
    });

    it('should accept file size within limit', async () => {
      const file = createMockFile('test.jpg', 'image/jpeg', 1024); // 1KB
      
      const result = await validateFile(file, {
        maxSize: '5MB'
      });

      expect(result).toEqual({ width: 800, height: 600 });
    });

    it('should reject image width too large', async () => {
      const file = createMockFile();
      
      await expect(validateFile(file, {
        maxWidth: 500
      })).rejects.toThrowImage2UrlError('Image width exceeds limit', 'DIMENSION_EXCEEDED');
    });

    it('should reject image height too large', async () => {
      const file = createMockFile();
      
      await expect(validateFile(file, {
        maxHeight: 500
      })).rejects.toThrowImage2UrlError('Image height exceeds limit', 'DIMENSION_EXCEEDED');
    });

    it('should accept image within dimension limits', async () => {
      const file = createMockFile();
      
      const result = await validateFile(file, {
        maxWidth: 1000,
        maxHeight: 1000
      });

      expect(result).toEqual({ width: 800, height: 600 });
    });

    it('should use default allowed types when none specified', async () => {
      const file = createMockFile('test.jpg', 'image/jpeg');
      
      const result = await validateFile(file, {});

      expect(result).toEqual({ width: 800, height: 600 });
    });

    it('should handle default allowed types correctly', async () => {
      const jpegFile = createMockFile('test.jpg', 'image/jpeg');
      const pngFile = createMockFile('test.png', 'image/png');
      const webpFile = createMockFile('test.webp', 'image/webp');
      const gifFile = createMockFile('test.gif', 'image/gif');

      await expect(validateFile(jpegFile, {})).resolves.toBeDefined();
      await expect(validateFile(pngFile, {})).resolves.toBeDefined();
      await expect(validateFile(webpFile, {})).resolves.toBeDefined();
      await expect(validateFile(gifFile, {})).rejects.toThrowImage2UrlError('File type not allowed', 'TYPE_NOT_ALLOWED');
    });

    it('should handle complex validation with all limits', async () => {
      const file = createMockFile('test.jpg', 'image/jpeg', 1024);
      
      const result = await validateFile(file, {
        maxSize: '5MB',
        allowedTypes: ['image/jpeg'],
        maxWidth: 1000,
        maxHeight: 1000
      });

      expect(result).toEqual({ width: 800, height: 600 });
    });
  });

  describe('readImageDimensions', () => {
    it('should read image dimensions successfully', async () => {
      const file = createMockFile();
      
      const result = await readImageDimensions(file);

      expect(result).toEqual({ width: 800, height: 600 });
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(file);
      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('mock-url');
    });

    it('should handle image load error', async () => {
      const file = createMockFile();
      
      // Simulate image load error
      setTimeout(() => {
        if (mockImage.onerror) {
          mockImage.onerror(new Event('error'));
        }
      }, 0);

      await expect(readImageDimensions(file)).rejects.toThrow();
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(file);
      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('mock-url');
    });

    it('should handle blob input', async () => {
      const blob = new Blob(['test'], { type: 'image/jpeg' });
      
      const result = await readImageDimensions(blob);

      expect(result).toEqual({ width: 800, height: 600 });
    });
  });

  describe('DEFAULT_ALLOWED_TYPES', () => {
    it('should contain expected image types', () => {
      expect(DEFAULT_ALLOWED_TYPES).toContain('image/png');
      expect(DEFAULT_ALLOWED_TYPES).toContain('image/jpeg');
      expect(DEFAULT_ALLOWED_TYPES).toContain('image/webp');
      expect(DEFAULT_ALLOWED_TYPES).toHaveLength(3);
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