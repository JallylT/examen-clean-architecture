import { EanCode, EntityId, SkuCode } from '@mdm-core/domain/shared-kernel/value-objects';

export enum MediaFormatType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  PDF = 'PDF',
  DOCUMENT = 'DOCUMENT'
}

export interface ProcessedMedia {
  format: MediaFormatType;
  size: number;
  mimeType: string;
}

export interface IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean;
  validate(file: Buffer): boolean;
  process(file: Buffer, fileName: string): ProcessedMedia;
}

export interface MediaMetadata {
  eanCode: string | null;
  skuCode: string | null;
  linkType: string | null;
}

export class Media {
  private constructor(
    public readonly id: EntityId,
    public readonly fileName: string,
    public readonly originalFileName: string,
    public readonly format: MediaFormatType,
    public readonly mimeType: string,
    public readonly url: string,
    public readonly size: number,
    public readonly uploadedAt: Date,
    public readonly parsedMetadata: MediaMetadata
  ) {}

  static create(params: {
    id?: string;
    fileName: string;
    originalFileName: string;
    format: MediaFormatType;
    mimeType: string;
    url: string;
    size: number;
    parsedMetadata: MediaMetadata;
  }): Media {
    if (!params.fileName || params.fileName.trim().length === 0) {
      throw new Error('Media fileName is required');
    }

    return new Media(
      EntityId.create(params.id),
      params.fileName,
      params.originalFileName,
      params.format,
      params.mimeType,
      params.url,
      params.size,
      new Date(),
      params.parsedMetadata
    );
  }
}

export class ProductMediaLink {
  private constructor(
    public readonly id: EntityId,
    public readonly productEan: EanCode,
    public readonly productSku: SkuCode | null,
    public readonly mediaId: EntityId,
    public readonly linkType: string,
    public readonly linkedAt: Date
  ) {}

  static create(params: {
    id?: string;
    productEan: string;
    productSku?: string;
    mediaId: string;
    linkType: string;
  }): ProductMediaLink {
    const ean = EanCode.create(params.productEan);
    const sku = params.productSku ? SkuCode.create(params.productSku) : null;
    const mediaId = EntityId.create(params.mediaId);

    return new ProductMediaLink(
      EntityId.create(params.id),
      ean,
      sku,
      mediaId,
      params.linkType || 'general',
      new Date()
    );
  }
}
