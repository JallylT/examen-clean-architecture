import { Product, Typology } from '@pim/domain/entities/product';
import { IProductRepository, ITypologyRepository } from '@pim/domain/interfaces/repositories';
import { EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export interface UpdateProductRequest {
  productId: string;
  name?: string;
  attributes?: Record<string, any>;
}

export class UpdateProductUseCase {
  constructor(
    private readonly productRepository: IProductRepository,
    private readonly typologyRepository: ITypologyRepository
  ) {}

  async execute(request: UpdateProductRequest): Promise<Product> {
    const product = await this.productRepository.findById(EntityId.create(request.productId));

    if (!product) {
      throw new Error(`Product with ID ${request.productId} not found`);
    }

    const typology = await this.typologyRepository.findById(product.typologyId);

    if (!typology) {
      throw new Error(`Typology not found`);
    }

    const updatedProduct = product.update({
      name: request.name,
      attributes: request.attributes,
      typology
    });

    await this.productRepository.save(updatedProduct);

    return updatedProduct;
  }
}
