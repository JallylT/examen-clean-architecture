import { Media, ProductMediaLink } from '@dam/domain/entities/media';
import { IMediaRepository, IProductMediaLinkRepository } from '@dam/domain/interfaces/repositories';
import { EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export class InMemoryMediaRepository implements IMediaRepository {
  private medias: Map<string, Media> = new Map();

  async save(media: Media): Promise<void> {
    this.medias.set(media.id.value, media);
  }

  async findById(id: EntityId): Promise<Media | null> {
    return this.medias.get(id.value) || null;
  }

  async findAll(): Promise<Media[]> {
    return Array.from(this.medias.values());
  }

  async findByEanCode(eanCode: string): Promise<Media[]> {
    return Array.from(this.medias.values()).filter(
      media => media.parsedMetadata.eanCode === eanCode
    );
  }

  clear(): void {
    this.medias.clear();
  }
}

export class InMemoryProductMediaLinkRepository implements IProductMediaLinkRepository {
  private links: Map<string, ProductMediaLink> = new Map();

  async save(link: ProductMediaLink): Promise<void> {
    this.links.set(link.id.value, link);
  }

  async findByMediaId(mediaId: EntityId): Promise<ProductMediaLink[]> {
    return Array.from(this.links.values()).filter(
      link => link.mediaId.equals(mediaId)
    );
  }

  async findByProductEan(eanCode: string): Promise<ProductMediaLink[]> {
    return Array.from(this.links.values()).filter(
      link => link.productEan.value === eanCode
    );
  }

  clear(): void {
    this.links.clear();
  }
}
