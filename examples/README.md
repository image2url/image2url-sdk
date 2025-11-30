# Image2Url SDK Examples

This directory contains comprehensive examples demonstrating how to use the Image2Url SDK in various scenarios.

## 📁 Examples Structure

- [**basic-nextjs**](./basic-nextjs) - Simple Next.js app with image upload
- [**react-custom-backend**](./react-custom-backend) - React app with custom backend
- [**advanced-configuration**](./advanced-configuration) - Advanced features and configuration
- [**typescript-strict**](./typescript-strict) - Strict TypeScript setup
- [**multi-step-upload**](./multi-step-upload) - Multi-step upload process with progress
- [**drag-drop**](./drag-drop) - Drag and drop upload interface
- [**file-manager**](./file-manager) - Complete file management system

## 🚀 Quick Start

Each example is a complete, runnable project. To run an example:

```bash
# Navigate to the example directory
cd examples/basic-nextjs

# Install dependencies
npm install

# Run the development server
npm run dev

# Open your browser to the specified URL
# Usually http://localhost:3000
```

## 📋 Prerequisites

- Node.js 18+
- npm, yarn, or pnpm
- Basic knowledge of React and/or Next.js

## 🔧 Environment Setup

Most examples require environment variables. Copy the example `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Then add your Image2Url API key:

```env
IMAGE2URL_API_KEY=your_api_key_here
```

## 📖 Example Descriptions

### Basic Next.js Example

**Location:** `examples/basic-nextjs`

A minimal Next.js application demonstrating:

- Image upload with preview
- Progress tracking
- Error handling
- Basic validation

**Features:**

- App Router structure
- Tailwind CSS styling
- Responsive design
- Toast notifications

**Run:** `npm run dev` → http://localhost:3000

### React Custom Backend Example

**Location:** `examples/react-custom-backend`

React frontend with Express.js backend demonstrating:

- Custom authentication
- File validation
- Custom upload service integration
- CORS handling

**Features:**

- Express.js API server
- JWT authentication
- Custom file storage (local/Cloudinary)
- Request logging

**Run:**

```bash
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
npm run client
```

### Advanced Configuration Example

**Location:** `examples/advanced-configuration`

Demonstrates advanced SDK features:

- Image optimization
- Custom retry logic
- Multiple upload services
- Advanced error handling

**Features:**

- Image compression
- WebP conversion
- EXIF data stripping
- Chunked uploads
- Multiple upload providers

### TypeScript Strict Example

**Location:** `examples/typescript-strict`

Strict TypeScript configuration demonstrating:

- Type safety
- Custom types
- Generic components
- Error type handling

**Features:**

- Strict TypeScript config
- Custom hooks with types
- Generic upload component
- Type-safe error handling

### Multi-Step Upload Example

**Location:** `examples/multi-step-upload`

Complex upload workflow demonstrating:

- Step-by-step process
- Progress tracking
- Upload cancellation
- Resume functionality

**Features:**

- Multi-step wizard UI
- Upload pause/resume
- Progress indicators
- File preview management

### Drag and Drop Example

**Location:** `examples/drag-drop`

Modern drag and drop interface:

- Drag and drop zones
- Multiple file selection
- File type validation
- Upload queue management

**Features:**

- Drag and drop UI
- Multiple file uploads
- Upload queue
- Real-time progress

### File Manager Example

**Location:** `examples/file-manager`

Complete file management system:

- File upload, view, delete
- Folder organization
- Search and filter
- User permissions

**Features:**

- File CRUD operations
- Folder structure
- Search functionality
- User authentication
- Permission system

## 🛠️ Common Patterns

### Basic Upload Pattern

```typescript
import { useImageUpload } from '@image2url/react';

function UploadComponent() {
  const { upload, isUploading, progress, error } = useImageUpload({
    endpoint: '/api/upload',
    onSuccess: (url) => console.log('Success:', url),
    onError: (error) => console.error('Error:', error)
  });

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) await upload(file);
  };

  return (
    <input
      type="file"
      accept="image/*"
      onChange={handleFileChange}
      disabled={isUploading}
    />
  );
}
```

### Advanced Configuration Pattern

```typescript
const { upload } = useImageUpload({
  endpoint: "/api/upload",
  limits: {
    maxSize: "5MB",
    allowedTypes: ["image/jpeg", "image/png"],
    maxWidth: 1920,
    maxHeight: 1080,
  },
  optimization: {
    compress: true,
    quality: 0.8,
    stripExif: true,
    convertToWebP: true,
  },
  retry: {
    attempts: 5,
    backoffMs: 1000,
  },
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```

### Next.js API Handler Pattern

```typescript
// pages/api/upload.ts
import { createUploadHandler } from "@image2url/next";

export const config = {
  api: { bodyParser: false },
};

const handler = createUploadHandler({
  allowCors: true,
  maxUploadSize: "5MB",
  apiKey: process.env.IMAGE2URL_API_KEY,
  auth: async (req) => {
    // Custom authentication logic
    const token = req.headers.get("authorization");
    if (!isValidToken(token)) {
      throw new Error("Unauthorized");
    }
  },
});

export default handler;
```

## 🔧 Customization

Each example can be customized by modifying:

1. **Environment variables** in `.env.local`
2. **Configuration options** in the hook and handler
3. **Styling** to match your design system
4. **Upload endpoints** to point to your backend
5. **Validation rules** based on your requirements

## 🐛 Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure your Next.js handler has `allowCors: true`
2. **File Size Errors**: Check `maxUploadSize` configuration
3. **Type Errors**: Verify TypeScript configuration
4. **API Key Errors**: Ensure `IMAGE2URL_API_KEY` is set correctly

### Debug Mode

Enable debug mode for troubleshooting:

```typescript
// React Hook
const { upload } = useImageUpload({
  debug: true, // Logs detailed information
});

// Next.js Handler
const handler = createUploadHandler({
  debug: true, // Enables console logging
});
```

## 🤝 Contributing

To add a new example:

1. Create a new directory in `examples/`
2. Add a `README.md` with description
3. Include a `package.json` with dependencies
4. Add setup instructions
5. Update this main `README.md`

## 📚 Additional Resources

- [Image2Url SDK Documentation](../README.md)
- [React Hook API Reference](../packages/react/README.md)
- [Next.js Handler API Reference](../packages/next/README.md)
- [Image2Url Service](https://www.image2url.com)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)

## 💬 Support

If you have questions about any example:

- 📖 Check the example's README.md
- 🐛 [Open an issue](https://github.com/image2url/sdk/issues)
- 💬 Join our [Discord community](https://discord.gg/image2url)
- 📧 Email support@image2url.com
