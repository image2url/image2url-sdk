import { renderHook, act, waitFor } from '@testing-library/react';
import { useImageUpload } from '../index';
import { Image2UrlError } from '../errors';
import * as uploadUtils from '../utils/upload';
import * as optimizeUtils from '../utils/optimize';
import * as validateUtils from '../utils/validate';

// Mock the utils
jest.mock('../utils/upload');
jest.mock('../utils/optimize');
jest.mock('../utils/validate');
jest.mock('../utils/bytes');

const mockUploadWithRetry = uploadUtils.uploadWithRetry as jest.MockedFunction<typeof uploadUtils.uploadWithRetry>;
const mockOptimizeImage = optimizeUtils.optimizeImage as jest.MockedFunction<typeof optimizeUtils.optimizeImage>;
const mockValidateFile = validateUtils.validateFile as jest.MockedFunction<typeof validateUtils.validateFile>;

// Mock console methods
const consoleSpy = {
  error: jest.spyOn(console, 'error').mockImplementation(),
};

describe('useImageUpload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset fetch mock
    global.fetch = jest.fn();
    // Reset URL mock
    global.URL.createObjectURL = jest.fn(() => 'mock-object-url');
    global.URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const createMockFile = (name = 'test.jpg', type = 'image/jpeg', size = 1024) => {
    const file = new File(['test'], name, { type });
    Object.defineProperty(file, 'size', { value: size });
    return file;
  };

  describe('Basic functionality', () => {
    it('should initialize with default values', () => {
      const { result } = renderHook(() => useImageUpload());

      expect(result.current.isUploading).toBe(false);
      expect(result.current.progress).toBe(0);
      expect(result.current.url).toBeUndefined();
      expect(result.current.previewUrl).toBeUndefined();
      expect(result.current.error).toBeUndefined();
    });

    it('should use custom options', () => {
      const customOptions = {
        endpoint: '/custom-upload',
        preview: false,
        limits: { maxSize: '10MB' },
      };

      const { result } = renderHook(() => useImageUpload(customOptions));

      expect(result.current.isUploading).toBe(false);
      expect(result.current.progress).toBe(0);
    });
  });

  describe('Upload process', () => {
    it('should handle successful upload', async () => {
      const mockFile = createMockFile();
      const mockResult = { url: 'https://example.com/uploaded.jpg' };
      
      mockValidateFile.mockResolvedValue({ width: 800, height: 600 });
      mockOptimizeImage.mockResolvedValue({
        file: mockFile,
        width: 800,
        height: 600,
      });
      mockUploadWithRetry.mockResolvedValue(mockResult);

      const onSuccess = jest.fn();
      const { result } = renderHook(() => useImageUpload({
        onSuccess,
        endpoint: '/api/upload'
      }));

      await act(async () => {
        await result.current.upload(mockFile);
      });

      expect(mockValidateFile).toHaveBeenCalledWith(mockFile, expect.any(Object));
      expect(mockOptimizeImage).toHaveBeenCalledWith(mockFile, { width: 800, height: 600 }, expect.any(Object));
      expect(mockUploadWithRetry).toHaveBeenCalledWith(mockFile, expect.any(Object), expect.any(AbortSignal), expect.any(Function));
      expect(result.current.url).toBe(mockResult.url);
      expect(result.current.isUploading).toBe(false);
      expect(result.current.progress).toBe(100);
      expect(result.current.error).toBeUndefined();
      expect(onSuccess).toHaveBeenCalledWith(mockResult.url);
    });

    it('should handle upload progress', async () => {
      const mockFile = createMockFile();
      const mockResult = { url: 'https://example.com/uploaded.jpg' };
      
      mockValidateFile.mockResolvedValue({ width: 800, height: 600 });
      mockOptimizeImage.mockResolvedValue({
        file: mockFile,
        width: 800,
        height: 600,
      });

      let progressCallback: ((progress: number) => void) | undefined;
      mockUploadWithRetry.mockImplementation((file, opts, signal, onProgress) => {
        progressCallback = onProgress;
        return Promise.resolve(mockResult);
      });

      const { result } = renderHook(() => useImageUpload());

      await act(async () => {
        const uploadPromise = result.current.upload(mockFile);
        
        // Simulate progress updates
        if (progressCallback) {
          progressCallback(25);
          await waitFor(() => expect(result.current.progress).toBe(25));
          
          progressCallback(50);
          await waitFor(() => expect(result.current.progress).toBe(50));
          
          progressCallback(100);
          await waitFor(() => expect(result.current.progress).toBe(100));
        }
        
        await uploadPromise;
      });

      expect(result.current.url).toBe(mockResult.url);
    });

    it('should handle upload errors', async () => {
      const mockFile = createMockFile();
      const mockError = new Image2UrlError('Upload failed', 'SERVER_ERROR');
      
      mockValidateFile.mockResolvedValue({ width: 800, height: 600 });
      mockOptimizeImage.mockResolvedValue({
        file: mockFile,
        width: 800,
        height: 600,
      });
      mockUploadWithRetry.mockRejectedValue(mockError);

      const onError = jest.fn();
      const { result } = renderHook(() => useImageUpload({
        onError
      }));

      await act(async () => {
        try {
          await result.current.upload(mockFile);
        } catch (error) {
          // Expected to throw
        }
      });

      expect(result.current.error).toBe(mockError);
      expect(result.current.isUploading).toBe(false);
      expect(result.current.url).toBeUndefined();
      expect(onError).toHaveBeenCalledWith(mockError);
    });

    it('should handle validation errors', async () => {
      const mockFile = createMockFile();
      const mockError = new Image2UrlError('File too large', 'SIZE_EXCEEDED');
      
      mockValidateFile.mockRejectedValue(mockError);

      const onError = jest.fn();
      const { result } = renderHook(() => useImageUpload({
        onError
      }));

      await act(async () => {
        try {
          await result.current.upload(mockFile);
        } catch (error) {
          // Expected to throw
        }
      });

      expect(mockOptimizeImage).not.toHaveBeenCalled();
      expect(mockUploadWithRetry).not.toHaveBeenCalled();
      expect(result.current.error).toBe(mockError);
      expect(onError).toHaveBeenCalledWith(mockError);
    });
  });

  describe('Preview functionality', () => {
    it('should generate preview when enabled', async () => {
      const mockFile = createMockFile();
      const mockResult = { url: 'https://example.com/uploaded.jpg' };
      
      mockValidateFile.mockResolvedValue({ width: 800, height: 600 });
      mockOptimizeImage.mockResolvedValue({
        file: mockFile,
        width: 800,
        height: 600,
      });
      mockUploadWithRetry.mockResolvedValue(mockResult);

      const { result } = renderHook(() => useImageUpload({
        preview: true
      }));

      await act(async () => {
        await result.current.upload(mockFile);
      });

      expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockFile);
      expect(result.current.previewUrl).toBe('mock-object-url');
    });

    it('should not generate preview when disabled', async () => {
      const mockFile = createMockFile();
      const mockResult = { url: 'https://example.com/uploaded.jpg' };
      
      mockValidateFile.mockResolvedValue({ width: 800, height: 600 });
      mockOptimizeImage.mockResolvedValue({
        file: mockFile,
        width: 800,
        height: 600,
      });
      mockUploadWithRetry.mockResolvedValue(mockResult);

      const { result } = renderHook(() => useImageUpload({
        preview: false
      }));

      await act(async () => {
        await result.current.upload(mockFile);
      });

      expect(global.URL.createObjectURL).not.toHaveBeenCalled();
      expect(result.current.previewUrl).toBeUndefined();
    });
  });

  describe('Upload management', () => {
    it('should reset state correctly', async () => {
      const mockFile = createMockFile();
      const mockError = new Image2UrlError('Upload failed', 'SERVER_ERROR');
      
      mockValidateFile.mockRejectedValue(mockError);

      const { result } = renderHook(() => useImageUpload());

      // Trigger an error
      await act(async () => {
        try {
          await result.current.upload(mockFile);
        } catch (error) {
          // Expected to throw
        }
      });

      expect(result.current.error).toBe(mockError);

      // Reset
      act(() => {
        result.current.reset();
      });

      expect(result.current.error).toBeUndefined();
      expect(result.current.url).toBeUndefined();
      expect(result.current.previewUrl).toBeUndefined();
      expect(result.current.progress).toBe(0);
      expect(result.current.isUploading).toBe(false);
    });

    it('should abort upload correctly', async () => {
      const mockFile = createMockFile();
      
      mockValidateFile.mockResolvedValue({ width: 800, height: 600 });
      mockOptimizeImage.mockResolvedValue({
        file: mockFile,
        width: 800,
        height: 600,
      });

      let abortSignal: AbortSignal | undefined;
      mockUploadWithRetry.mockImplementation((file, opts, signal) => {
        abortSignal = signal;
        return new Promise((resolve, reject) => {
          if (signal?.aborted) {
            reject(new DOMException('Aborted', 'AbortError'));
          }
        });
      });

      const { result } = renderHook(() => useImageUpload());

      // Start upload
      let uploadPromise: Promise<any>;
      await act(async () => {
        uploadPromise = result.current.upload(mockFile);
      });

      // Abort upload
      act(() => {
        result.current.abort();
      });

      if (abortSignal) {
        expect(abortSignal.aborted).toBe(true);
      }

      expect(result.current.error?.code).toBe('ABORTED');
    });

    it('should revoke preview correctly', () => {
      const { result } = renderHook(() => useImageUpload());

      // Set a preview URL manually
      act(() => {
        (result.current as any).previewRef.current = 'mock-preview-url';
        (result.current as any).setPreviewUrl('mock-preview-url');
      });

      // Revoke preview
      act(() => {
        result.current.revokePreview();
      });

      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('mock-preview-url');
      expect(result.current.previewUrl).toBeUndefined();
    });
  });

  describe('Option overrides', () => {
    it('should merge options correctly', async () => {
      const mockFile = createMockFile();
      const mockResult = { url: 'https://example.com/uploaded.jpg' };
      
      mockValidateFile.mockResolvedValue({ width: 800, height: 600 });
      mockOptimizeImage.mockResolvedValue({
        file: mockFile,
        width: 800,
        height: 600,
      });
      mockUploadWithRetry.mockResolvedValue(mockResult);

      const defaultOptions = {
        endpoint: '/default',
        preview: true,
        limits: { maxSize: '5MB' },
        optimization: { quality: 0.8 },
        retry: { attempts: 3 },
      };

      const { result } = renderHook(() => useImageUpload(defaultOptions));

      const overrideOptions = {
        endpoint: '/override',
        limits: { maxSize: '10MB' },
        optimization: { quality: 0.9 },
      };

      await act(async () => {
        await result.current.upload(mockFile, overrideOptions);
      });

      // Check that the merged options were used
      expect(mockUploadWithRetry).toHaveBeenCalledWith(
        mockFile,
        expect.objectContaining({
          endpoint: '/override',
          limits: expect.objectContaining({
            maxSize: '10MB',
            allowedTypes: expect.any(Array), // Should use default
          }),
          optimization: expect.objectContaining({
            quality: 0.9,
            compress: expect.any(Boolean), // Should use default
          }),
          retry: expect.objectContaining({
            attempts: 3, // Should use default
          }),
        }),
        expect.any(AbortSignal),
        expect.any(Function)
      );
    });
  });

  describe('Memory management', () => {
    it('should clean up on unmount', () => {
      const { unmount } = renderHook(() => useImageUpload());

      unmount();

      // Should not throw errors during cleanup
      expect(true).toBe(true);
    });

    it('should clean up preview on unmount', () => {
      const { unmount } = renderHook(() => useImageUpload({
        preview: true
      }));

      // Manually set a preview to test cleanup
      // This simulates what would happen during an upload
      global.URL.createObjectURL('mock-file' as any);
      
      unmount();

      // Verify cleanup doesn't throw
      expect(global.URL.revokeObjectURL).toHaveBeenCalled();
    });
  });
});