import { Product, Typology } from '../entities/product';
import { EanCode, EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export interface IProductRepository {
  save(product: Product): Promise<void>;
  findById(id: EntityId): Promise<Product | null>;
  findByEan(ean: EanCode): Promise<Product | null>;
  findAll(): Promise<Product[]>;
}

export interface ITypologyRepository {
  save(typology: Typology): Promise<void>;
  findById(id: EntityId): Promise<Typology | null>;
  findByName(name: string): Promise<Typology | null>;
  findAll(): Promise<Typology[]>;
}

export interface IProductFinder {
  findByEan(ean: string): Promise<{ id: string; eanCode: string } | null>;
}
