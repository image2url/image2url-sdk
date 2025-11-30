# Basic Next.js Example

A complete Next.js application demonstrating the Image2Url SDK with React integration.

## 🚀 Features

- **Image Upload**: Click or drag & drop to upload images
- **Progress Tracking**: Real-time upload progress indicator
- **Preview**: Local image preview before upload
- **Validation**: File type and size validation
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Gallery**: Display uploaded images in a gallery
- **Responsive Design**: Works on desktop and mobile devices

## 🛠️ Setup

### Prerequisites

- Node.js 18+
- npm, yarn, or pnpm

### Installation

1. **Clone the example** (or navigate to the example directory):

   ```bash
   cd examples/basic-nextjs
   ```

2. **Install dependencies**:

   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Set up environment variables**:

   ```bash
   cp .env.local.example .env.local
   ```

4. **Add your Image2Url API key** to `.env.local`:

   ```env
   IMAGE2URL_API_KEY=your_api_key_here
   ```

   Get your API key from [Image2Url](https://www.image2url.com).

### Running the Example

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
basic-nextjs/
├── pages/
│   ├── _app.tsx              # App configuration
│   ├── index.tsx             # Main upload page
│   └── api/
│       └── upload.ts         # Next.js upload handler
├── styles/
│   └── globals.css           # Global styles
├── .env.local.example        # Environment variables template
├── package.json              # Dependencies
└── README.md                 # This file
```

## 💻 Usage

### Basic Upload

The example demonstrates a complete image upload flow:

```typescript
import { useImageUpload } from '@image2url/react';

function UploadComponent() {
  const {
    upload,
    isUploading,
    progress,
    previewUrl,
    url,
    error
  } = useImageUpload({
    endpoint: '/api/upload',
    onSuccess: (url) => console.log('Success:', url),
    onError: (error) => console.error('Error:', error),
  });

  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (file) {
      try {
        await upload(file);
      } catch (error) {
        // Error handled by onError callback
      }
    }
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        disabled={isUploading}
      />

      {isUploading && (
        <div>Uploading... {progress}%</div>
      )}

      {previewUrl && (
        <img src={previewUrl} alt="Preview" />
      )}

      {url && (
        <div>
          <h4>Uploaded!</h4>
          <img src={url} alt="Uploaded" />
        </div>
      )}

      {error && (
        <div>Error: {error.message}</div>
      )}
    </div>
  );
}
```

### Next.js API Handler

The server-side upload handler:

```typescript
// pages/api/upload.ts
import { createUploadHandler } from "@image2url/next";

export const config = {
  api: {
    bodyParser: false,
  },
};

const handler = createUploadHandler({
  apiKey: process.env.IMAGE2URL_API_KEY,
  allowCors: true,
  allowedDomains: ["localhost:3000"],
  maxUploadSize: "5MB",
  timeoutMs: 30000,
});

export default handler;
```

## ⚙️ Configuration

### React Hook Configuration

The example uses these configuration options:

```typescript
useImageUpload({
  endpoint: "/api/upload",
  limits: {
    maxSize: "5MB",
    allowedTypes: ["image/jpeg", "image/png", "image/webp"],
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
```

### Next.js Handler Configuration

The server handler is configured with:

```typescript
createUploadHandler({
  apiKey: process.env.IMAGE2URL_API_KEY,
  allowCors: true,
  allowedDomains: ["localhost:3000"],
  maxUploadSize: "5MB",
  timeoutMs: 30000,
  headers: {
    "User-Agent": "Image2Url-Example/1.0",
  },
  debug: process.env.NODE_ENV === "development",
});
```

## 🔧 Customization

### Adding New Features

1. **Custom Validation**: Add file-specific validation logic
2. **Image Preview**: Enhance preview with zoom or crop functionality
3. **Gallery Management**: Add image editing or organization features
4. **Upload Queue**: Support multiple simultaneous uploads

### Styling

The example uses custom CSS in `styles/globals.css`. You can:

- Modify colors and spacing
- Add animations and transitions
- Implement dark mode
- Use CSS-in-JS libraries like styled-components

### Error Handling

The example demonstrates comprehensive error handling:

```typescript
onError: (error) => {
  switch (error.code) {
    case "SIZE_EXCEEDED":
      alert("File is too large. Maximum size is 5MB.");
      break;
    case "TYPE_NOT_ALLOWED":
      alert("Invalid file type. Please upload an image.");
      break;
    case "NETWORK_ERROR":
      alert("Network error. Please check your connection.");
      break;
    default:
      alert(`Upload failed: ${error.message}`);
  }
};
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## 📚 Learn More

- [Image2Url SDK Documentation](../../README.md)
- [React Hook API Reference](../../packages/react/README.md)
- [Next.js Handler API Reference](../../packages/next/README.md)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)

## 🤝 Contributing

Found an issue or want to improve this example?

1. [Open an issue](https://github.com/image2url/sdk/issues)
2. [Submit a pull request](https://github.com/image2url/sdk/pulls)
3. Check the [contributing guide](../../CONTRIBUTING.md)

## 📄 License

MIT © Image2Url
