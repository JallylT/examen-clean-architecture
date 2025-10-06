import { Media, ProductMediaLink } from '../entities/media';
import { EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export interface IMediaRepository {
  save(media: Media): Promise<void>;
  findById(id: EntityId): Promise<Media | null>;
  findAll(): Promise<Media[]>;
  findByEanCode(eanCode: string): Promise<Media[]>;
}

export interface IProductMediaLinkRepository {
  save(link: ProductMediaLink): Promise<void>;
  findByMediaId(mediaId: EntityId): Promise<ProductMediaLink[]>;
  findByProductEan(eanCode: string): Promise<ProductMediaLink[]>;
}

export interface IMediaLinker {
  linkMediaToProduct(mediaId: string, productId: string): Promise<void>;
}

export interface IStorageService {
  upload(file: Buffer, fileName: string): Promise<string>;
  getUrl(fileName: string): string;
}
