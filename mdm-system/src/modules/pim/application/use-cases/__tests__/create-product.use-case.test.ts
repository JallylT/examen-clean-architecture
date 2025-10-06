import { CreateProductUseCase } from '../create-product.use-case';
import { IProductRepository, ITypologyRepository } from '@pim/domain/interfaces/repositories';
import { IEventBus } from '@mdm-core/domain/events/domain-events';
import { AttributeType } from '@pim/domain/entities/product';

describe('CreateProductUseCase', () => {
  let createProductUseCase: CreateProductUseCase;
  let mockProductRepository: jest.Mocked<IProductRepository>;
  let mockTypologyRepository: jest.Mocked<ITypologyRepository>;
  let mockEventBus: jest.Mocked<IEventBus>;

  beforeEach(() => {
    mockProductRepository = {
      save: jest.fn().mockResolvedValue(undefined),
      findById: jest.fn(),
      findByEan: jest.fn().mockResolvedValue(null),
      findAll: jest.fn()
    };

    mockTypologyRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByName: jest.fn(),
      findAll: jest.fn()
    };

    mockEventBus = {
      publish: jest.fn(),
      subscribe: jest.fn()
    };

    createProductUseCase = new CreateProductUseCase(
      mockProductRepository,
      mockTypologyRepository,
      mockEventBus
    );
  });

  it('should create a product with valid attributes according to typology', async () => {
    const typology = {
      id: { value: 'typ-1' },
      name: 'Électronique',
      attributeDefinitions: [
        {
          key: 'processeur',
          label: 'Processeur',
          type: AttributeType.STRING,
          required: true
        },
        {
          key: 'ram',
          label: 'RAM',
          type: AttributeType.NUMBER,
          required: true
        }
      ],
      createdAt: new Date(),
      validateAttributes: jest.fn().mockReturnValue({ valid: true, errors: [] })
    };

    mockTypologyRepository.findById.mockResolvedValue(typology as any);

    const result = await createProductUseCase.execute({
      eanCode: '1234567890123',
      name: 'Laptop Dell XPS',
      typologyId: 'typ-1',
      attributes: {
        processeur: 'Intel i7',
        ram: 16
      }
    });

    expect(result).toBeDefined();
    expect(result.name).toBe('Laptop Dell XPS');
    expect(result.attributes.processeur).toBe('Intel i7');
    expect(result.attributes.ram).toBe(16);
    expect(mockProductRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Laptop Dell XPS'
      })
    );
    expect(mockEventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: 'ProductCreated'
      })
    );
  });

  it('should throw error when product with same EAN already exists', async () => {
    mockProductRepository.findByEan.mockResolvedValue({} as any);

    await expect(
      createProductUseCase.execute({
        eanCode: '1234567890123',
        name: 'Laptop',
        typologyId: 'typ-1',
        attributes: {}
      })
    ).rejects.toThrow('Product with EAN 1234567890123 already exists');
  });

  it('should throw error when typology not found', async () => {
    mockProductRepository.findByEan.mockResolvedValue(null);
    mockTypologyRepository.findById.mockResolvedValue(null);

    await expect(
      createProductUseCase.execute({
        eanCode: '1234567890123',
        name: 'Laptop',
        typologyId: 'typ-invalid',
        attributes: {}
      })
    ).rejects.toThrow('Typology with ID typ-invalid not found');
  });
});
