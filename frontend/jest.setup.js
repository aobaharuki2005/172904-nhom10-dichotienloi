// Mock dùng chung cho mọi test: jest-expo stub ExpoCrypto nên randomUUID() mặc định trả undefined.
let mockCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `00000000-0000-4000-8000-${String(++mockCounter).padStart(12, '0')}`),
}));
