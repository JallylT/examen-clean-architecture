import { Request, Response, NextFunction } from 'express';
import { CreateProductUseCase } from '@pim/application/use-cases/create-product.use-case';
import { UpdateProductUseCase } from '@pim/application/use-cases/update-product.use-case';
import { IProductRepository } from '@pim/domain/interfaces/repositories';
import { EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export class ProductController {
  constructor(
    private readonly createProductUseCase: CreateProductUseCase,
    private readonly updateProductUseCase: UpdateProductUseCase,
    private readonly productRepository: IProductRepository
  ) {}

  async createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eanCode, name, typologyId, attributes = {} } = req.body;

      if (!eanCode || !name || !typologyId) {
        res.status(400).json({ error: 'Missing required fields: eanCode, name, typologyId' });
        return;
      }

      const product = await this.createProductUseCase.execute({
        eanCode,
        name,
        typologyId,
        attributes: attributes || {}
      });

      res.status(201).json({
        id: product.id.value,
        eanCode: product.eanCode.value,
        name: product.name,
        typologyId: product.typologyId.value,
        attributes: product.attributes,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      });
    } catch (error: any) {
      next(error);
    }
  }

  async updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { name, attributes } = req.body;

      const product = await this.updateProductUseCase.execute({
        productId: id,
        name,
        attributes
      });

      res.status(200).json({
        id: product.id.value,
        eanCode: product.eanCode.value,
        name: product.name,
        typologyId: product.typologyId.value,
        attributes: product.attributes,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      });
    } catch (error: any) {
      next(error);
    }
  }

  async getProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const product = await this.productRepository.findById(EntityId.create(id));

      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      res.status(200).json({
        id: product.id.value,
        eanCode: product.eanCode.value,
        name: product.name,
        typologyId: product.typologyId.value,
        attributes: product.attributes,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      });
    } catch (error: any) {
      next(error);
    }
  }

  async listProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const products = await this.productRepository.findAll();

      // Return array directly for easier frontend consumption
      res.status(200).json(products.map(p => ({
        id: p.id.value,
        eanCode: p.eanCode.value,
        name: p.name,
        typologyId: p.typologyId.value,
        attributes: p.attributes,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt
      })));
    } catch (error: any) {
      next(error);
    }
  }
}
