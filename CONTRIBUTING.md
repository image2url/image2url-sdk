# Contributing to Image2Url SDK

Thank you for your interest in contributing to Image2Url SDK! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm, yarn, or pnpm
- Git
- Basic knowledge of TypeScript, React, and Next.js

### Development Setup

1. **Fork and clone the repository**

```bash
git clone https://github.com/your-username/image2url-sdk.git
cd image2url-sdk
```

2. **Install dependencies**

```bash
# Install all dependencies for the monorepo
npm install

# Or use yarn
yarn install
```

3. **Run the development setup**

```bash
# Build all packages
npm run build

# Run tests to ensure everything works
npm test
```

## 📁 Project Structure

```
image2url-sdk/
├── packages/
│   ├── react/                 # React package
│   │   ├── src/
│   │   │   ├── __tests__/     # React tests
│   │   │   ├── utils/         # Utility functions
│   │   │   ├── errors.ts      # Error types
│   │   │   ├── types.ts       # TypeScript types
│   │   │   └── index.ts       # Main exports
│   │   ├── package.json
│   │   └── README.md
│   └── next/                  # Next.js package
│       ├── src/
│       │   ├── __tests__/     # Next.js tests
│       │   ├── errors.ts      # Error types
│       │   ├── types.ts       # TypeScript types
│       │   └── index.ts       # Main exports
│       ├── package.json
│       └── README.md
├── examples/                  # Usage examples
├── __tests__/                 # Integration tests
├── docs/                      # Additional documentation
├── jest.config.js            # Jest configuration
├── jest.setup.js             # Jest setup
├── .eslintrc.js              # ESLint configuration
├── tsconfig.base.json        # TypeScript base config
├── package.json              # Root package.json
└── README.md                 # Main README
```

## 🛠️ Development Workflow

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-fix-name
```

### 2. Make Your Changes

- Follow the existing code style and patterns
- Write tests for new functionality
- Update documentation as needed
- Ensure TypeScript types are correct

### 3. Run Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Lint the code
npm run lint

# Type check
npm run type-check
```

### 4. Commit Your Changes

Follow [Conventional Commits](https://www.conventionalcommits.org/) specification:

```bash
# Feature
git commit -m "feat: add new image optimization feature"

# Bug fix
git commit -m "fix: resolve upload progress callback issue"

# Documentation
git commit -m "docs: update API documentation"

# Tests
git commit -m "test: add integration tests for upload flow"
```

### 5. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a pull request on GitHub with a clear description of your changes.

## 📝 Code Guidelines

### TypeScript

- Use strict TypeScript configuration
- Provide proper types for all functions and parameters
- Export types that are useful for consumers
- Use interfaces for object shapes
- Prefer explicit returns over implicit any

### Code Style

- Use ESLint configuration (enforced by pre-commit hooks)
- Use Prettier for consistent formatting
- Keep functions small and focused
- Write descriptive variable and function names
- Add JSDoc comments for complex functions

### Testing

- Write unit tests for all new functionality
- Aim for high test coverage
- Test both success and error cases
- Use descriptive test names
- Mock external dependencies
- Test integration between components

### Documentation

- Update README.md files for API changes
- Add inline comments for complex logic
- Update examples when adding new features
- Keep API documentation in sync with code

## 🧪 Testing Guidelines

### Unit Tests

```typescript
// Example unit test
import { renderHook, act } from "@testing-library/react";
import { useImageUpload } from "../index";

describe("useImageUpload", () => {
  it("should initialize with default values", () => {
    const { result } = renderHook(() => useImageUpload());

    expect(result.current.isUploading).toBe(false);
    expect(result.current.progress).toBe(0);
  });

  it("should handle successful upload", async () => {
    // Test implementation
  });
});
```

### Integration Tests

```typescript
// Example integration test
import { createUploadHandler } from "../../packages/next/src/index";
import { useImageUpload } from "../../packages/react/src/index";

describe("Integration Tests", () => {
  it("should handle complete upload flow", async () => {
    // Test the complete flow from React to Next.js
  });
});
```

### Test Coverage

- Aim for 80%+ test coverage
- Focus on critical paths and error handling
- Test edge cases and boundary conditions
- Use meaningful test data

## 🐛 Bug Reports

When reporting bugs, please include:

- **Clear description** of the issue
- **Steps to reproduce** the problem
- **Expected behavior**
- **Actual behavior**
- **Environment details** (Node version, browser, etc.)
- **Minimal reproduction example** if possible

### Bug Report Template

```markdown
## Bug Description

Clear description of the bug

## Steps to Reproduce

1. Step one
2. Step two
3. Step three

## Expected Behavior

What should happen

## Actual Behavior

What actually happens

## Environment

- Node.js version:
- Browser:
- OS:
- Image2Url SDK version:

## Additional Context

Any additional information
```

## ✨ Feature Requests

When requesting features, please include:

- **Clear description** of the feature
- **Use case** and motivation
- **Proposed implementation** (if you have ideas)
- **Alternative approaches** considered

### Feature Request Template

```markdown
## Feature Description

Clear description of the requested feature

## Use Case

Why this feature is needed

## Proposed Implementation

How you think it should be implemented

## Alternatives Considered

Other approaches you thought about
```

## 📦 Publishing

### Version Management

- Follow [Semantic Versioning](https://semver.org/)
- Update package versions for breaking changes
- Use conventional commits for automatic changelog generation

### Release Process

1. Update version numbers in package.json files
2. Update CHANGELOG.md
3. Create release tag
4. Publish packages to npm

```bash
# Build packages
npm run build

# Publish (requires npm auth)
npm run publish
```

## 🔧 Development Tools

### Useful Scripts

```bash
# Development
npm run dev          # Start development mode
npm run build        # Build all packages
npm run clean        # Clean build artifacts

# Testing
npm test             # Run all tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage

# Code Quality
npm run lint         # Run ESLint
npm run lint:fix     # Fix linting issues
npm run type-check   # Run TypeScript type checking

# Release
npm run version      # Version packages
npm run publish      # Publish to npm
```

### Debugging

- Use VS Code with TypeScript and Jest extensions
- Enable debug mode in tests:
  ```typescript
  const { upload } = useImageUpload({ debug: true });
  ```
- Use browser dev tools for React debugging
- Use Node.js debugger for Next.js handler debugging

## 🤝 Community

### Getting Help

- Check existing issues and documentation
- Ask questions in GitHub discussions
- Join our Discord community
- Check the examples directory

### Code of Conduct

- Be respectful and inclusive
- Welcome newcomers and help them learn
- Focus on constructive feedback
- Follow the [Contributor Covenant](https://www.contributor-covenant.org/)

## 📚 Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React Documentation](https://react.dev/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Library](https://testing-library.com/docs/)
- [Conventional Commits](https://www.conventionalcommits.org/)

## 🎉 Recognition

Contributors will be recognized in:

- README.md contributors section
- Release notes
- GitHub contributor statistics
- Annual contribution reports

Thank you for contributing to Image2Url SDK! 🚀
