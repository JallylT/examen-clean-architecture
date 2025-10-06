import { Request, Response, NextFunction } from 'express';
import { UploadMediaUseCase } from '@dam/application/use-cases/upload-media.use-case';
import { IMediaRepository, IProductMediaLinkRepository } from '@dam/domain/interfaces/repositories';
import { EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export class MediaController {
  constructor(
    private readonly uploadMediaUseCase: UploadMediaUseCase,
    private readonly mediaRepository: IMediaRepository,
    private readonly linkRepository: IProductMediaLinkRepository
  ) {}

  async uploadMedia(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }

      const media = await this.uploadMediaUseCase.execute({
        file: req.file.buffer,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype
      });

      res.status(201).json({
        id: media.id.value,
        fileName: media.fileName,
        originalFileName: media.originalFileName,
        format: media.format,
        url: media.url,
        size: media.size,
        parsedMetadata: media.parsedMetadata,
        uploadedAt: media.uploadedAt
      });
    } catch (error: any) {
      next(error);
    }
  }

  async getMedia(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const media = await this.mediaRepository.findById(EntityId.create(id));

      if (!media) {
        res.status(404).json({ error: 'Media not found' });
        return;
      }

      res.status(200).json({
        id: media.id.value,
        fileName: media.fileName,
        originalFileName: media.originalFileName,
        format: media.format,
        url: media.url,
        size: media.size,
        parsedMetadata: media.parsedMetadata,
        uploadedAt: media.uploadedAt
      });
    } catch (error: any) {
      next(error);
    }
  }

  async listMedias(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eanCode } = req.query;

      const medias = eanCode
        ? await this.mediaRepository.findByEanCode(eanCode as string)
        : await this.mediaRepository.findAll();

      // Return array directly for easier frontend consumption
      res.status(200).json(medias.map(m => ({
        id: m.id.value,
        title: m.fileName,
        originalFilename: m.originalFileName,
        fileName: m.fileName,
        format: m.format,
        fileSize: m.size,
        url: m.url,
        metadata: m.parsedMetadata,
        uploadedAt: m.uploadedAt
      })));
    } catch (error: any) {
      next(error);
    }
  }

  async getProductMediaLinks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eanCode } = req.params;
      const links = await this.linkRepository.findByProductEan(eanCode);

      res.status(200).json({
        count: links.length,
        links: links.map(l => ({
          id: l.id.value,
          productEan: l.productEan.value,
          productSku: l.productSku?.value,
          mediaId: l.mediaId.value,
          linkType: l.linkType,
          linkedAt: l.linkedAt
        }))
      });
    } catch (error: any) {
      next(error);
    }
  }
}
