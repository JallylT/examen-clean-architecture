import { Product, Typology } from '@pim/domain/entities/product';
import { IProductRepository, ITypologyRepository, IProductFinder } from '@pim/domain/interfaces/repositories';
import { EanCode, EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export class InMemoryProductRepository implements IProductRepository {
  private products: Map<string, Product> = new Map();

  async save(product: Product): Promise<void> {
    this.products.set(product.id.value, product);
  }

  async findById(id: EntityId): Promise<Product | null> {
    return this.products.get(id.value) || null;
  }

  async findByEan(ean: EanCode): Promise<Product | null> {
    for (const product of this.products.values()) {
      if (product.eanCode.equals(ean)) {
        return product;
      }
    }
    return null;
  }

  async findAll(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  clear(): void {
    this.products.clear();
  }
}

export class ProductFinderAdapter implements IProductFinder {
  constructor(private productRepository: IProductRepository) {}

  async findByEan(ean: string): Promise<{ id: string; eanCode: string } | null> {
    const product = await this.productRepository.findByEan(EanCode.create(ean));
    if (!product) return null;
    
    return {
      id: product.id.value,
      eanCode: product.eanCode.value
    };
  }
}

export class InMemoryTypologyRepository implements ITypologyRepository {
  private typologies: Map<string, Typology> = new Map();

  async save(typology: Typology): Promise<void> {
    this.typologies.set(typology.id.value, typology);
  }

  async findById(id: EntityId): Promise<Typology | null> {
    return this.typologies.get(id.value) || null;
  }

  async findByName(name: string): Promise<Typology | null> {
    for (const typology of this.typologies.values()) {
      if (typology.name === name) {
        return typology;
      }
    }
    return null;
  }

  async findAll(): Promise<Typology[]> {
    return Array.from(this.typologies.values());
  }

  clear(): void {
    this.typologies.clear();
  }
}
