import { StorageService } from './storage.service';

describe('StorageService Unit Tests', () => {
  let service: StorageService;

  const mockStoredFileModel = {
    create: jest.fn().mockImplementation((dto) =>
      Promise.resolve({
        id: 'mock-uuid-123',
        ...dto,
      }),
    ),
    findByPk: jest.fn(),
    findAndCountAll: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StorageService(mockStoredFileModel as any);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should save buffer, generate unique filename, and store metadata in DB', async () => {
    const buffer = Buffer.from('fake-image-binary-data');
    const originalName = 'my_test_snap.jpg';
    const mimeType = 'image/jpeg';

    const result = await service.saveBuffer(buffer, originalName, mimeType, {
      uploaderId: 'user-uuid-1',
      subfolder: 'test-crew',
    });

    expect(result).toBeDefined();
    expect(result.originalName).toBe(originalName);
    expect(result.mimeType).toBe(mimeType);
    expect(result.byteSize).toBe(buffer.length);
    expect(result.checksum).toBeDefined();
    expect(result.url).toContain('/uploads/test-crew/');
    expect(mockStoredFileModel.create).toHaveBeenCalled();
  });

  it('should correctly infer mime extensions for png files', async () => {
    const buffer = Buffer.from('png-data');
    const result = await service.saveBuffer(buffer, 'snap', 'image/png');
    expect(result.fileName).toMatch(/\.png$/);
  });
});
