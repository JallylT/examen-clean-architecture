import { Typology, AttributeDefinition } from '@pim/domain/entities/product';
import { ITypologyRepository } from '@pim/domain/interfaces/repositories';

export interface DefineTypologyRequest {
  name: string;
  attributeDefinitions: AttributeDefinition[];
}

export class DefineTypologyUseCase {
  constructor(
    private readonly typologyRepository: ITypologyRepository
  ) {}

  async execute(request: DefineTypologyRequest): Promise<Typology> {
    const existingTypology = await this.typologyRepository.findByName(request.name);

    if (existingTypology) {
      throw new Error(`Typology with name '${request.name}' already exists`);
    }

    const typology = Typology.create({
      name: request.name,
      attributeDefinitions: request.attributeDefinitions
    });

    await this.typologyRepository.save(typology);

    return typology;
  }
}
