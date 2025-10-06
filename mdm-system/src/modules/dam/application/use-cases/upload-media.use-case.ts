import { Media, IMediaFormatHandler, MediaMetadata } from '@dam/domain/entities/media';
import { IMediaRepository, IStorageService } from '@dam/domain/interfaces/repositories';
import { IEventBus, MediaUploadedEvent } from '@mdm-core/domain/events/domain-events';

export interface UploadMediaRequest {
  file: Buffer;
  fileName: string;
  mimeType: string;
}

export class UploadMediaUseCase {
  constructor(
    private readonly formatHandlers: IMediaFormatHandler[],
    private readonly mediaRepository: IMediaRepository,
    private readonly storageService: IStorageService,
    private readonly eventBus: IEventBus
  ) {}

  async execute(request: UploadMediaRequest): Promise<Media> {
    const handler = this.formatHandlers.find(h => 
      h.canHandle(request.fileName, request.mimeType)
    );

    if (!handler) {
      throw new Error(`Unsupported media format: ${request.mimeType}`);
    }

    if (!handler.validate(request.file)) {
      throw new Error('Invalid media file');
    }

    const processed = handler.process(request.file, request.fileName);

    const storedFileName = `${Date.now()}_${request.fileName}`;
    const url = await this.storageService.upload(request.file, storedFileName);

    const parsedMetadata = this.parseFileName(request.fileName);

    const media = Media.create({
      fileName: storedFileName,
      originalFileName: request.fileName,
      format: processed.format,
      mimeType: processed.mimeType,
      url,
      size: processed.size,
      parsedMetadata
    });

    await this.mediaRepository.save(media);

    this.eventBus.publish(
      new MediaUploadedEvent(
        media.id.value,
        parsedMetadata.eanCode,
        parsedMetadata.skuCode
      )
    );

    return media;
  }

  private parseFileName(fileName: string): MediaMetadata {
    const eanMatch = fileName.match(/EAN(\d{13})/i);
    const skuMatch = fileName.match(/SKU([A-Za-z0-9]+)/i);
    const linkTypeMatch = fileName.match(/_([a-z]+)\.[a-z]+$/i);

    return {
      eanCode: eanMatch ? eanMatch[1] : null,
      skuCode: skuMatch ? skuMatch[1] : null,
      linkType: linkTypeMatch ? linkTypeMatch[1] : null
    };
  }
}
