import { LinkMediaToProductUseCase } from '../link-media-to-product.use-case';
import { IProductFinder } from '@pim/domain/interfaces/repositories';
import { IProductMediaLinkRepository } from '@dam/domain/interfaces/repositories';
import { IEventBus } from '@mdm-core/domain/events/domain-events';

describe('LinkMediaToProductUseCase', () => {
  let linkMediaUseCase: LinkMediaToProductUseCase;
  let mockProductFinder: jest.Mocked<IProductFinder>;
  let mockLinkRepository: jest.Mocked<IProductMediaLinkRepository>;
  let mockEventBus: jest.Mocked<IEventBus>;

  beforeEach(() => {
    mockProductFinder = {
      findByEan: jest.fn()
    };

    mockLinkRepository = {
      save: jest.fn().mockResolvedValue(undefined),
      findByMediaId: jest.fn(),
      findByProductEan: jest.fn()
    };

    mockEventBus = {
      publish: jest.fn(),
      subscribe: jest.fn()
    };

    linkMediaUseCase = new LinkMediaToProductUseCase(
      mockProductFinder,
      mockLinkRepository,
      mockEventBus
    );
  });

  it('should create link when product exists', async () => {
    mockProductFinder.findByEan.mockResolvedValue({
      id: 'prod-1',
      eanCode: '1234567890123'
    });

    const result = await linkMediaUseCase.execute({
      mediaId: 'media-1',
      eanCode: '1234567890123',
      skuCode: 'SKU789',
      linkType: 'front'
    });

    expect(result).toBeDefined();
    expect(result.productEan.value).toBe('1234567890123');
    expect(result.mediaId.value).toBe('media-1');
    expect(mockProductFinder.findByEan).toHaveBeenCalledWith('1234567890123');
    expect(mockLinkRepository.save).toHaveBeenCalled();
    expect(mockEventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'ProductMediaLinked'
      })
    );
  });

  it('should throw error when product does not exist', async () => {
    mockProductFinder.findByEan.mockResolvedValue(null);

    await expect(
      linkMediaUseCase.execute({
        mediaId: 'media-1',
        eanCode: '9999999999999',
        linkType: 'front'
      })
    ).rejects.toThrow('Product with EAN 9999999999999 not found');

    expect(mockLinkRepository.save).not.toHaveBeenCalled();
  });
});
