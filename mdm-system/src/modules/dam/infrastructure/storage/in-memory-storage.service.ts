import { IStorageService } from '@dam/domain/interfaces/repositories';

export class InMemoryStorageService implements IStorageService {
  private storage: Map<string, Buffer> = new Map();
  private baseUrl: string = 'http://localhost:3000/storage';

  async upload(file: Buffer, fileName: string): Promise<string> {
    this.storage.set(fileName, file);
    return this.getUrl(fileName);
  }

  getUrl(fileName: string): string {
    return `${this.baseUrl}/${fileName}`;
  }

  getFile(fileName: string): Buffer | undefined {
    return this.storage.get(fileName);
  }

  clear(): void {
    this.storage.clear();
  }
}
