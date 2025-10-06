import { Request, Response, NextFunction } from 'express';
import { DefineTypologyUseCase } from '@pim/application/use-cases/define-typology.use-case';
import { ITypologyRepository } from '@pim/domain/interfaces/repositories';
import { EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export class TypologyController {
  constructor(
    private readonly defineTypologyUseCase: DefineTypologyUseCase,
    private readonly typologyRepository: ITypologyRepository
  ) {}

  async defineTypology(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, attributeDefinitions } = req.body;

      if (!name || !attributeDefinitions) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
      }

      const typology = await this.defineTypologyUseCase.execute({
        name,
        attributeDefinitions
      });

      res.status(201).json({
        id: typology.id.value,
        name: typology.name,
        attributeDefinitions: typology.attributeDefinitions,
        createdAt: typology.createdAt
      });
    } catch (error: any) {
      next(error);
    }
  }

  async getTypology(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const typology = await this.typologyRepository.findById(EntityId.create(id));

      if (!typology) {
        res.status(404).json({ error: 'Typology not found' });
        return;
      }

      res.status(200).json({
        id: typology.id.value,
        name: typology.name,
        attributeDefinitions: typology.attributeDefinitions,
        createdAt: typology.createdAt
      });
    } catch (error: any) {
      next(error);
    }
  }

  async listTypologies(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const typologies = await this.typologyRepository.findAll();

      // Return array directly for easier frontend consumption
      res.status(200).json(typologies.map(t => ({
        id: t.id.value,
        name: t.name,
        attributeDefinitions: t.attributeDefinitions,
        createdAt: t.createdAt
      })));
    } catch (error: any) {
      next(error);
    }
  }
}
