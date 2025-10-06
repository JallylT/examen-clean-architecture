import { Product, Typology } from '@pim/domain/entities/product';
import { IProductRepository, ITypologyRepository } from '@pim/domain/interfaces/repositories';
import { IEventBus, ProductCreatedEvent } from '@mdm-core/domain/events/domain-events';

export interface CreateProductRequest {
  eanCode: string;
  name: string;
  typologyId: string;
  attributes: Record<string, any>;
}

export class CreateProductUseCase {
  constructor(
    private readonly productRepository: IProductRepository,
    private readonly typologyRepository: ITypologyRepository,
    private readonly eventBus: IEventBus
  ) {}

  async execute(request: CreateProductRequest): Promise<Product> {
    const eanCode = { value: request.eanCode, equals: (other: any) => other.value === request.eanCode } as any;
    const existingProduct = await this.productRepository.findByEan(eanCode);

    if (existingProduct) {
      throw new Error(`Product with EAN ${request.eanCode} already exists`);
    }

    const typologyId = { value: request.typologyId } as any;
    const typology = await this.typologyRepository.findById(typologyId);

    if (!typology) {
      throw new Error(`Typology with ID ${request.typologyId} not found`);
    }

    const product = Product.create({
      eanCode: request.eanCode,
      name: request.name,
      typologyId: request.typologyId,
      attributes: request.attributes,
      typology
    });

    await this.productRepository.save(product);

    this.eventBus.publish(
      new ProductCreatedEvent(product.id.value, product.eanCode.value)
    );

    return product;
  }
}
