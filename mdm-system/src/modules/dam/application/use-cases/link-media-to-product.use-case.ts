import { ProductMediaLink } from '@dam/domain/entities/media';
import { IProductMediaLinkRepository } from '@dam/domain/interfaces/repositories';
import { IProductFinder } from '@pim/domain/interfaces/repositories';
import { IEventBus, ProductMediaLinkedEvent } from '@mdm-core/domain/events/domain-events';

export interface LinkMediaToProductRequest {
  mediaId: string;
  eanCode: string;
  skuCode?: string;
  linkType?: string;
}

export class LinkMediaToProductUseCase {
  constructor(
    private readonly productFinder: IProductFinder,
    private readonly linkRepository: IProductMediaLinkRepository,
    private readonly eventBus: IEventBus
  ) {}

  async execute(request: LinkMediaToProductRequest): Promise<ProductMediaLink> {
    const product = await this.productFinder.findByEan(request.eanCode);

    if (!product) {
      throw new Error(`Product with EAN ${request.eanCode} not found`);
    }

    const link = ProductMediaLink.create({
      productEan: request.eanCode,
      productSku: request.skuCode,
      mediaId: request.mediaId,
      linkType: request.linkType || 'general'
    });

    await this.linkRepository.save(link);

    this.eventBus.publish(
      new ProductMediaLinkedEvent(link.id.value, request.eanCode, request.mediaId)
    );

    return link;
  }
}
