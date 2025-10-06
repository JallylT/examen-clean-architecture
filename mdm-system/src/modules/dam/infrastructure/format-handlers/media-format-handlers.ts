import { IMediaFormatHandler, ProcessedMedia, MediaFormatType } from '@dam/domain/entities/media';

export class ImageFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType.startsWith('image/');
  }

  validate(file: Buffer): boolean {
    return file.length > 0 && file.length < 10 * 1024 * 1024;
  }

  process(file: Buffer, fileName: string): ProcessedMedia {
    return {
      format: MediaFormatType.IMAGE,
      size: file.length,
      mimeType: this.getMimeType(fileName)
    };
  }

  private getMimeType(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'png':
        return 'image/png';
      case 'gif':
        return 'image/gif';
      case 'webp':
        return 'image/webp';
      default:
        return 'image/jpeg';
    }
  }
}

export class VideoFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType.startsWith('video/');
  }

  validate(file: Buffer): boolean {
    return file.length > 0 && file.length < 100 * 1024 * 1024;
  }

  process(file: Buffer, fileName: string): ProcessedMedia {
    return {
      format: MediaFormatType.VIDEO,
      size: file.length,
      mimeType: this.getMimeType(fileName)
    };
  }

  private getMimeType(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'mp4':
        return 'video/mp4';
      case 'avi':
        return 'video/x-msvideo';
      case 'mov':
        return 'video/quicktime';
      case 'webm':
        return 'video/webm';
      default:
        return 'video/mp4';
    }
  }
}

export class PdfFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
  }

  validate(file: Buffer): boolean {
    const pdfHeader = Buffer.from([0x25, 0x50, 0x44, 0x46]);
    return file.length > 0 && 
           file.length < 50 * 1024 * 1024 && 
           file.slice(0, 4).equals(pdfHeader);
  }

  process(file: Buffer, fileName: string): ProcessedMedia {
    return {
      format: MediaFormatType.PDF,
      size: file.length,
      mimeType: 'application/pdf'
    };
  }
}

export class DocumentFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType.startsWith('application/') || 
           fileName.toLowerCase().endsWith('.doc') ||
           fileName.toLowerCase().endsWith('.docx');
  }

  validate(file: Buffer): boolean {
    return file.length > 0 && file.length < 20 * 1024 * 1024;
  }

  process(file: Buffer, fileName: string): ProcessedMedia {
    return {
      format: MediaFormatType.DOCUMENT,
      size: file.length,
      mimeType: this.getMimeType(fileName)
    };
  }

  private getMimeType(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'doc':
        return 'application/msword';
      case 'docx':
        return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'txt':
        return 'text/plain';
      default:
        return 'application/octet-stream';
    }
  }
}
