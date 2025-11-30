# Changelog

All notable changes to Image2Url SDK will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial release of Image2Url SDK
- React hook for image uploads with progress tracking
- Next.js API route handler for server-side processing
- Comprehensive TypeScript support
- Image optimization and validation
- Retry logic with exponential backoff
- CORS support and authentication middleware
- Complete test suite with 80%+ coverage
- Extensive documentation and examples

### Features

#### @image2url/react

- `useImageUpload` hook with full configuration options
- File validation (type, size, dimensions)
- Image optimization (compression, WebP conversion, EXIF stripping)
- Progress tracking and cancellation
- Preview generation
- Error handling with detailed error codes

#### @image2url/next

- `createUploadHandler` for Next.js API routes
- Authentication middleware support
- CORS configuration
- File size and type validation
- Timeout handling
- Debug logging
- Environment variable configuration

#### Documentation

- Complete API reference documentation
- Getting started guides
- Integration examples
- Contributing guidelines

#### Testing

- Unit tests for all core functionality
- Integration tests for end-to-end flows
- Mock implementations for browser APIs
- Coverage reporting

### Developer Experience

- TypeScript strict mode
- ESLint configuration
- Automated testing and linting
- Build optimization with ES modules and CommonJS
- Changeset-based versioning
- Automated NPM publishing

## [0.1.0] - 2024-01-XX

### Added

- Initial implementation of Image2Url SDK
- React upload hook with progress tracking
- Next.js upload handler with security features
- Comprehensive error handling and validation
- Image optimization pipeline
- Complete documentation and examples
- Full test coverage

### Breaking Changes

- None (initial release)

### Deprecated

- None

### Removed

- None

### Security

- Input validation for file uploads
- CORS protection
- Authentication middleware support
- Size and type restrictions

### Fixed

- None (initial release)

---

## Versioning Strategy

This project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html):

### Major Version (X.0.0)

- Breaking changes that require users to update their code
- Removal of deprecated features
- Major architectural changes

### Minor Version (0.Y.0)

- New features added in a backward-compatible manner
- Enhancements to existing functionality
- Additional configuration options

### Patch Version (0.0.Z)

- Bug fixes that don't change functionality
- Security patches
- Performance improvements
- Documentation updates

### Release Process

1. **Development**: All changes are made on feature branches
2. **Testing**: Comprehensive test suite runs on all changes
3. **Changesets**: Changes are documented using changeset files
4. **Version**: Automated version bumping based on changesets
5. **Release**: Automated publishing to NPM and GitHub releases

### Package Versioning

All packages in the monorepo are versioned together to ensure compatibility:

- `@image2url/react`
- `@image2url/next`

### Support Timeline

- **Current**: Latest stable version with full support
- **Previous**: Security updates and critical bug fixes only
- **Unsupported**: No updates provided

For more information about releases and support, see our [Support Policy](SUPPORT.md).
