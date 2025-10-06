export interface DomainEvent<T = any> {
  eventType: string;
  occurredAt: Date;
  payload: T;
}

export class ProductCreatedEvent implements DomainEvent {
  readonly eventType = 'ProductCreated';
  readonly occurredAt: Date;

  constructor(
    public readonly productId: string,
    public readonly eanCode: string
  ) {
    this.occurredAt = new Date();
  }

  get payload() {
    return {
      productId: this.productId,
      eanCode: this.eanCode
    };
  }
}

export class MediaUploadedEvent implements DomainEvent {
  readonly eventType = 'MediaUploaded';
  readonly occurredAt: Date;

  constructor(
    public readonly mediaId: string,
    public readonly eanCode: string | null,
    public readonly skuCode: string | null
  ) {
    this.occurredAt = new Date();
  }

  get payload() {
    return {
      mediaId: this.mediaId,
      eanCode: this.eanCode,
      skuCode: this.skuCode
    };
  }
}

export class ProductMediaLinkedEvent implements DomainEvent {
  readonly eventType = 'ProductMediaLinked';
  readonly occurredAt: Date;

  constructor(
    public readonly linkId: string,
    public readonly productEan: string,
    public readonly mediaId: string
  ) {
    this.occurredAt = new Date();
  }

  get payload() {
    return {
      linkId: this.linkId,
      productEan: this.productEan,
      mediaId: this.mediaId
    };
  }
}

export interface IEventBus {
  publish<T>(event: DomainEvent<T>): void;
  subscribe<T>(eventType: string, handler: (event: DomainEvent<T>) => void | Promise<void>): void;
}
