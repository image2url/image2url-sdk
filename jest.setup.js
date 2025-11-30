import '@testing-library/jest-dom';

// Mock Next.js router
jest.mock('next/router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    pathname: '/',
    query: {},
    asPath: '/',
  }),
}));

// Mock Next.js navigation (App Router)
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

// Mock FormData for testing
global.FormData = class FormData {
  constructor() {
    this.data = new Map();
  }
  
  append(name, value, fileName) {
    this.data.set(name, { value, fileName });
  }
  
  get(name) {
    const item = this.data.get(name);
    return item ? item.value : null;
  }
  
  entries() {
    return Array.from(this.data.entries()).map(([key, item]) => [key, item.value]);
  }
};

// Mock File constructor
global.File = class File {
  constructor(bits, name, options = {}) {
    this.name = name;
    this.size = bits.reduce((acc, bit) => acc + (typeof bit === 'string' ? bit.length : bit.size || 0), 0);
    this.type = options.type || '';
    this.lastModified = Date.now();
  }
};

// Mock Blob
global.Blob = class Blob {
  constructor(bits = [], options = {}) {
    this.size = bits.reduce((acc, bit) => acc + (typeof bit === 'string' ? bit.length : bit.size || 0), 0);
    this.type = options.type || '';
  }
};

// Mock XMLHttpRequest for upload tests
global.XMLHttpRequest = class XMLHttpRequest {
  constructor() {
    this.readyState = 0;
    this.status = 0;
    this.statusText = '';
    this.responseText = '';
    this.upload = { addEventListener: jest.fn() };
    this.onreadystatechange = null;
    this.onload = null;
    this.onerror = null;
    this.onabort = null;
  }
  
  open(method, url, async = true) {
    this.method = method;
    this.url = url;
    this.async = async;
    this.readyState = 1;
    if (this.onreadystatechange) this.onreadystatechange();
  }
  
  setRequestHeader(name, value) {
    this.headers = this.headers || {};
    this.headers[name] = value;
  }
  
  send(data) {
    this.readyState = 2;
    if (this.onreadystatechange) this.onreadystatechange();
    
    // Simulate async request
    setTimeout(() => {
      this.readyState = 3;
      if (this.onreadystatechange) this.onreadystatechange();
      
      setTimeout(() => {
        this.readyState = 4;
        this.status = 200;
        this.responseText = JSON.stringify({ url: 'https://example.com/test.jpg' });
        if (this.onreadystatechange) this.onreadystatechange();
        if (this.onload) this.onload();
      }, 50);
    }, 50);
    
    return data;
  }
  
  abort() {
    this.readyState = 0;
    this.status = 0;
    if (this.onabort) this.onabort();
  }
};

// Mock fetch for Next.js handler tests
global.fetch = jest.fn();

// Mock console methods for cleaner test output
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
  log: jest.fn(),
};

// Mock URL.createObjectURL and revokeObjectURL
global.URL.createObjectURL = jest.fn(() => 'mock-object-url');
global.URL.revokeObjectURL = jest.fn();

// Mock Image constructor for dimension reading
global.Image = class Image {
  constructor() {
    this.naturalWidth = 800;
    this.naturalHeight = 600;
    setTimeout(() => {
      if (this.onload) this.onload();
    }, 0);
  }
  
  set src(value) {
    // Simulate image loading
    setTimeout(() => {
      if (this.onerror && value.includes('error')) {
        this.onerror();
      } else if (this.onload) {
        this.onload();
      }
    }, 10);
  }
};

// Mock AbortSignal.timeout for older Node.js versions
if (!global.AbortSignal.timeout) {
  global.AbortSignal.timeout = jest.fn(() => {
    const controller = new AbortController();
    return controller.signal;
  });
}