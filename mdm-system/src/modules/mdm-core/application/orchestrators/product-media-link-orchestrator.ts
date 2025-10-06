import { IEventBus, MediaUploadedEvent } from '@mdm-core/domain/events/domain-events';
import { IProductFinder } from '@pim/domain/interfaces/repositories';
import { LinkMediaToProductUseCase } from '@dam/application/use-cases/link-media-to-product.use-case';

export class ProductMediaLinkOrchestrator {
  constructor(
    private readonly eventBus: IEventBus,
    private readonly linkMediaUseCase: LinkMediaToProductUseCase
  ) {
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.eventBus.subscribe('MediaUploaded', (event: any) => this.handleMediaUploaded(event));
  }

  private async handleMediaUploaded(event: any): Promise<void> {
    if (!event.eanCode) {
      console.log(`Media ${event.mediaId} uploaded without EAN code, skipping auto-link`);
      return;
    }

    try {
      await this.linkMediaUseCase.execute({
        mediaId: event.mediaId,
        eanCode: event.eanCode,
        skuCode: event.skuCode || undefined,
        linkType: 'auto-linked'
      });
      
      console.log(`Successfully linked media ${event.mediaId} to product ${event.eanCode}`);
    } catch (error) {
      console.error(`Failed to auto-link media ${event.mediaId} to product ${event.eanCode}:`, error);
    }
  }
}
