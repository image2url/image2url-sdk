import React, { useState } from 'react';
import { useImageUpload, Image2UrlError } from '@image2url/react';

export default function Home() {
  const [uploadedImages, setUploadedImages] = useState<Array<{ url: string; name: string }>>([]);

  const {
    upload,
    isUploading,
    progress,
    previewUrl,
    url,
    error,
    reset,
  } = useImageUpload({
    endpoint: '/api/upload',
    onSuccess: (uploadedUrl) => {
      console.log('Upload successful:', uploadedUrl);
      
      // Add to uploaded images list
      const fileName = `image_${Date.now()}.jpg`;
      setUploadedImages(prev => [...prev, { url: uploadedUrl, name: fileName }]);
      
      // Show success message
      alert('Image uploaded successfully!');
    },
    onError: (error) => {
      console.error('Upload failed:', error);
      
      // Handle different error types
      switch (error.code) {
        case 'SIZE_EXCEEDED':
          alert('File is too large. Maximum size is 5MB.');
          break;
        case 'TYPE_NOT_ALLOWED':
          alert('Invalid file type. Please upload an image (JPG, PNG, WebP).');
          break;
        case 'NETWORK_ERROR':
          alert('Network error. Please check your connection and try again.');
          break;
        case 'RETRY_EXHAUSTED':
          alert('Upload failed after multiple attempts. Please try again.');
          break;
        default:
          alert(`Upload failed: ${error.message}`);
      }
    },
    // Configuration
    limits: {
      maxSize: '5MB',
      allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
      maxWidth: 2048,
      maxHeight: 2048,
    },
    optimization: {
      compress: true,
      quality: 0.85,
      stripExif: true,
      convertToWebP: false,
    },
    retry: {
      attempts: 3,
      backoffMs: 1000,
    },
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      reset(); // Reset any previous state
      await upload(file);
    } catch (error) {
      // Error is already handled by onError callback
      console.error('Upload error caught:', error);
    }
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const file = event.dataTransfer.files[0];
    if (!file) return;

    try {
      reset();
      await upload(file);
    } catch (error) {
      console.error('Drop upload error:', error);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Image2Url SDK - Basic Example</h1>
        <p>
          Upload images using the Image2Url SDK with React and Next.js.
          This example demonstrates basic file upload with progress tracking and error handling.
        </p>
      </div>

      <div className="upload-section">
        <div
          className={`drop-zone ${isUploading ? 'uploading' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <input
            type="file"
            id="file-input"
            accept="image/*"
            onChange={handleFileSelect}
            disabled={isUploading}
            style={{ display: 'none' }}
          />
          <label htmlFor="file-input" className="file-input-label">
            {isUploading ? (
              <div className="uploading-content">
                <div className="spinner" />
                <p>Uploading... {progress}%</p>
              </div>
            ) : (
              <div className="drop-content">
                <div className="upload-icon">📤</div>
                <p>Click to select or drag and drop an image here</p>
                <small>Supported formats: JPG, PNG, WebP (Max 5MB)</small>
              </div>
            )}
          </label>

          {isUploading && (
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error.message} (Code: {error.code})
          </div>
        )}

        {(previewUrl || url) && (
          <div className="preview-section">
            <h3>Preview & Result</h3>
            <div className="preview-grid">
              {previewUrl && (
                <div className="preview-item">
                  <h4>Preview (Local)</h4>
                  <img src={previewUrl} alt="Preview" className="preview-image" />
                </div>
              )}
              {url && (
                <div className="preview-item">
                  <h4>Uploaded Image</h4>
                  <img src={url} alt="Uploaded" className="uploaded-image" />
                  <div className="image-info">
                    <strong>URL:</strong>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="url-link">
                      {url}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {uploadedImages.length > 0 && (
        <div className="gallery-section">
          <h3>Uploaded Images Gallery</h3>
          <div className="gallery-grid">
            {uploadedImages.map((image, index) => (
              <div key={index} className="gallery-item">
                <img
                  src={image.url}
                  alt={image.name}
                  className="gallery-image"
                />
                <div className="gallery-item-info">
                  <span className="image-name">{image.name}</span>
                  <button
                    onClick={() => removeImage(index)}
                    className="remove-button"
                    aria-label="Remove image"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="features-section">
        <h3>Features Demonstrated</h3>
        <div className="features-grid">
          <div className="feature-item">
            <h4>🖼️ Image Upload</h4>
            <p>Click or drag & drop to upload images</p>
          </div>
          <div className="feature-item">
            <h4>📊 Progress Tracking</h4>
            <p>Real-time upload progress indicator</p>
          </div>
          <div className="feature-item">
            <h4>👁️ Preview</h4>
            <p>Local image preview before upload</p>
          </div>
          <div className="feature-item">
            <h4>🛡️ Validation</h4>
            <p>File type and size validation</p>
          </div>
          <div className="feature-item">
            <h4>🔄 Retry Logic</h4>
            <p>Automatic retry on network failures</p>
          </div>
          <div className="feature-item">
            <h4>⚡ Optimization</h4>
            <p>Image compression and optimization</p>
          </div>
        </div>
      </div>

      <div className="code-section">
        <h3>Code Example</h3>
        <div className="code-example">
          <pre>{`import { useImageUpload } from '@image2url/react';

const { upload, isUploading, progress, url, error } = useImageUpload({
  endpoint: '/api/upload',
  onSuccess: (url) => console.log('Success:', url),
  onError: (error) => console.error('Error:', error),
  limits: { maxSize: '5MB' },
  optimization: { quality: 0.85 },
});

const handleUpload = async (file) => {
  try {
    await upload(file);
  } catch (error) {
    // Handled by onError callback
  }
};`}</pre>
        </div>
      </div>

      <div className="footer">
        <p>
          Built with <a href="https://nextjs.org" target="_blank" rel="noopener noreferrer">Next.js</a> and{' '}
          <a href="https://react.dev" target="_blank" rel="noopener noreferrer">React</a> using the{' '}
          <a href="https://github.com/image2url/sdk" target="_blank" rel="noopener noreferrer">
            Image2Url SDK
          </a>
        </p>
      </div>
    </div>
  );
}