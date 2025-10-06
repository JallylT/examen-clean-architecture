export class EanCode {
  private constructor(public readonly value: string) {}

  static create(value: string): EanCode {
    if (!value || !this.isValid(value)) {
      throw new Error('Invalid EAN code: must be 13 digits');
    }
    return new EanCode(value);
  }

  private static isValid(value: string): boolean {
    return /^\d{13}$/.test(value);
  }

  equals(other: EanCode): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

export class SkuCode {
  private constructor(public readonly value: string) {}

  static create(value: string): SkuCode {
    if (!value || value.length < 3) {
      throw new Error('Invalid SKU code: must be at least 3 characters');
    }
    return new SkuCode(value);
  }

  equals(other: SkuCode): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

export class EntityId {
  private constructor(public readonly value: string) {}

  static create(value?: string): EntityId {
    return new EntityId(value || this.generate());
  }

  private static generate(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  equals(other: EntityId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
