import { UploadMediaUseCase } from '../upload-media.use-case';
import { IMediaFormatHandler, MediaFormatType } from '@dam/domain/entities/media';
import { IMediaRepository, IStorageService } from '@dam/domain/interfaces/repositories';
import { IEventBus } from '@mdm-core/domain/events/domain-events';

describe('UploadMediaUseCase', () => {
  let uploadMediaUseCase: UploadMediaUseCase;
  let mockFormatHandlers: IMediaFormatHandler[];
  let mockMediaRepository: jest.Mocked<IMediaRepository>;
  let mockStorageService: jest.Mocked<IStorageService>;
  let mockEventBus: jest.Mocked<IEventBus>;

  beforeEach(() => {
    const mockImageHandler: IMediaFormatHandler = {
      canHandle: jest.fn((fileName, mimeType) => mimeType.startsWith('image/')),
      validate: jest.fn(() => true),
      process: jest.fn(() => ({
        format: MediaFormatType.IMAGE,
        size: 1024,
        mimeType: 'image/jpeg'
      }))
    };

    mockFormatHandlers = [mockImageHandler];

    mockMediaRepository = {
      save: jest.fn().mockResolvedValue(undefined),
      findById: jest.fn(),
      findAll: jest.fn(),
      findByEanCode: jest.fn()
    };

    mockStorageService = {
      upload: jest.fn().mockResolvedValue('http://localhost:3000/storage/test.jpg'),
      getUrl: jest.fn()
    };

    mockEventBus = {
      publish: jest.fn(),
      subscribe: jest.fn()
    };

    uploadMediaUseCase = new UploadMediaUseCase(
      mockFormatHandlers,
      mockMediaRepository,
      mockStorageService,
      mockEventBus
    );
  });

  it('should upload media and parse EAN and SKU from filename', async () => {
    const file = Buffer.from('fake-image-content');
    const fileName = 'EAN1234567890123_SKU789_front.jpg';
    const mimeType = 'image/jpeg';

    const result = await uploadMediaUseCase.execute({
      file,
      fileName,
      mimeType
    });

    expect(result).toBeDefined();
    expect(result.originalFileName).toBe(fileName);
    expect(result.format).toBe(MediaFormatType.IMAGE);
    expect(result.parsedMetadata.eanCode).toBe('1234567890123');
    expect(result.parsedMetadata.skuCode).toBe('789');
    expect(result.parsedMetadata.linkType).toBe('front');
    expect(mockStorageService.upload).toHaveBeenCalled();
    expect(mockMediaRepository.save).toHaveBeenCalled();
    expect(mockEventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'MediaUploaded',
        eanCode: '1234567890123',
        skuCode: '789'
      })
    );
  });

  it('should upload media without EAN/SKU if not in filename', async () => {
    const file = Buffer.from('fake-image-content');
    const fileName = 'product-photo.jpg';
    const mimeType = 'image/jpeg';

    const result = await uploadMediaUseCase.execute({
      file,
      fileName,
      mimeType
    });

    expect(result).toBeDefined();
    expect(result.parsedMetadata.eanCode).toBeNull();
    expect(result.parsedMetadata.skuCode).toBeNull();
    expect(mockEventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eanCode: null,
        skuCode: null
      })
    );
  });

  it('should throw error for unsupported media format', async () => {
    const file = Buffer.from('fake-content');
    const fileName = 'file.unknown';
    const mimeType = 'application/x-unknown';

    await expect(
      uploadMediaUseCase.execute({
        file,
        fileName,
        mimeType
      })
    ).rejects.toThrow('Unsupported media format');
  });
});
