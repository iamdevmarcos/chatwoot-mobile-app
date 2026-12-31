module.exports = {
  fetch: jest.fn(),
  config: jest.fn(() => ({ fetch: jest.fn() })),
  fs: {
    dirs: { CacheDir: '/cache', DocumentDir: '/documents' },
    exists: jest.fn().mockResolvedValue(false),
    stat: jest.fn(),
    hash: jest.fn(),
    unlink: jest.fn().mockResolvedValue(undefined),
  },
};
