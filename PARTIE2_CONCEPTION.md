# Partie 2 - Étude de cas et conception

## C1. Modélisation (10 pts)

### Architecture globale Clean Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          FRAMEWORKS & DRIVERS                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │  API REST    │  │   MongoDB    │  │   File Storage (S3)      │  │
│  │  (Express)   │  │   Postgres   │  │                          │  │
│  └──────────────┘  └──────────────┘  └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                        INTERFACE ADAPTERS                            │
│  ┌──────────────────────┐         ┌──────────────────────────────┐ │
│  │  PIM Controllers     │         │   DAM Controllers            │ │
│  │  PIM Repositories    │         │   DAM Repositories           │ │
│  │  PIM Presenters      │         │   Media Parsers              │ │
│  └──────────────────────┘         └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                          APPLICATION / USE CASES                     │
│  ┌───────────────────────┐        ┌───────────────────────────────┐│
│  │  PIM Use Cases        │        │   DAM Use Cases               ││
│  │  - CreateProduct      │        │   - UploadMedia               ││
│  │  - UpdateProduct      │        │   - LinkMediaToProduct        ││
│  │  - DefineTypology     │        │   - ProcessMediaByFormat      ││
│  └───────────────────────┘        └───────────────────────────────┘│
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┤
│  │              MDM Core Orchestration                             ││
│  │  - ProductMediaLinkOrchestrator                                 ││
│  │  - EventBus (découplage PIM <-> DAM)                            ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────────────┐
│                          ENTITIES / DOMAIN                           │
│  ┌─────────────────────┐          ┌──────────────────────────────┐ │
│  │  PIM Entities       │          │   DAM Entities               │ │
│  │  - Product          │          │   - Media                    │ │
│  │  - Typology         │          │   - MediaFormat              │ │
│  │  - DynamicAttribute │          │   - ProductMediaLink         │ │
│  └─────────────────────┘          └──────────────────────────────┘ │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┤
│  │              Shared Kernel                                      ││
│  │  - EntityId, ValueObjects, DomainEvents                         ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
```

### Principales entités métier

#### PIM Domain

**Product**
```typescript
class Product {
  id: ProductId
  eanCode: EanCode           // Value Object
  name: string
  typology: TypologyId
  attributes: Map<string, any>  // Attributs dynamiques selon typologie
  createdAt: Date
  updatedAt: Date
}
```

**Typology**
```typescript
class Typology {
  id: TypologyId
  name: string              // ex: "Électronique", "Textile"
  attributeDefinitions: AttributeDefinition[]
}
```

**AttributeDefinition**
```typescript
class AttributeDefinition {
  key: string               // ex: "processeur", "couleur"
  label: string             // ex: "Processeur", "Couleur"
  type: AttributeType       // STRING, NUMBER, ENUM, BOOLEAN
  required: boolean
  validationRules: ValidationRule[]
}
```

#### DAM Domain

**Media**
```typescript
class Media {
  id: MediaId
  fileName: string
  originalFileName: string
  format: MediaFormat
  url: string
  size: number
  uploadedAt: Date
  parsedMetadata: {
    eanCode?: string
    skuCode?: string
  }
}
```

**MediaFormat**
```typescript
enum MediaFormatType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  PDF = 'PDF',
  DOCUMENT = 'DOCUMENT'
}

interface IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean
  validate(file: Buffer): boolean
  process(file: Buffer): ProcessedMedia
}
```

**ProductMediaLink**
```typescript
class ProductMediaLink {
  id: LinkId
  productEan: EanCode
  productSku?: SkuCode
  mediaId: MediaId
  linkType: string          // ex: "front", "back", "manual"
  linkedAt: Date
}
```

#### MDM Core

**Shared Kernel**
```typescript
class EanCode {
  value: string
  
  constructor(value: string) {
    if (!this.isValid(value)) throw new Error('Invalid EAN code');
    this.value = value;
  }
  
  private isValid(value: string): boolean {
    return /^[0-9]{13}$/.test(value);  // EAN-13
  }
}

class SkuCode {
  value: string
  
  constructor(value: string) {
    if (!value || value.length < 3) throw new Error('Invalid SKU code');
    this.value = value;
  }
}
```

### Flux de données - Exemple : Upload média avec liaison automatique

```
1. [USER] Upload fichier "EAN1234567890123_SKU789_front.jpg"
                    │
                    ▼
2. [DAM Controller] Reçoit le fichier
                    │
                    ▼
3. [UploadMediaUseCase] 
   - Parse le nom : extractEan("EAN1234567890123"), extractSku("SKU789")
   - Crée entité Media avec metadata
   - Appelle IMediaRepository.save(media)
   - Émet événement : MediaUploadedEvent { mediaId, eanCode, skuCode }
                    │
                    ▼
4. [MDM Core - EventBus] Reçoit MediaUploadedEvent
                    │
                    ▼
5. [LinkMediaToProductUseCase]
   - Reçoit événement via handler
   - Vérifie existence du produit : IProductRepository.findByEan(eanCode)
   - Si existe : crée ProductMediaLink
   - Appelle IProductMediaLinkRepository.save(link)
   - Émet événement : ProductMediaLinkedEvent
                    │
                    ▼
6. [Response] Retourne au client : 
   { mediaId, linkedToProduct: true, eanCode: "EAN1234567890123" }
```

---

## C2. Justification des choix (10 pts)

### Application du Dependency Inversion Principle (DIP)

**1. Séparation Use Cases / Repositories**

Les use cases dépendent d'**interfaces**, pas d'implémentations concrètes :

```typescript
// Dans la couche Application (Use Cases)
interface IProductRepository {
  save(product: Product): Promise<void>
  findByEan(ean: EanCode): Promise<Product | null>
}

class CreateProductUseCase {
  constructor(
    private productRepository: IProductRepository,  // Dépendance abstraite
    private typologyRepository: ITypologyRepository
  ) {}
  
  async execute(request: CreateProductRequest): Promise<Product> {
    const typology = await this.typologyRepository.findById(request.typologyId);
    // Validation des attributs selon la typologie
    const product = Product.create(request, typology);
    await this.productRepository.save(product);
    return product;
  }
}

// Dans la couche Infrastructure
class MongoProductRepository implements IProductRepository {
  async save(product: Product): Promise<void> {
    // Implémentation MongoDB
  }
  
  async findByEan(ean: EanCode): Promise<Product | null> {
    // Implémentation MongoDB
  }
}

// Injection de dépendance dans le point d'entrée
const productRepo = new MongoProductRepository(mongoClient);
const typologyRepo = new MongoTypologyRepository(mongoClient);
const useCase = new CreateProductUseCase(productRepo, typologyRepo);
```

**Bénéfices** :
- Le use case peut être testé avec des mocks
- On peut changer de BD (Mongo → Postgres) sans toucher au use case
- Le domaine ne connaît pas les détails d'infrastructure

### Application du Open/Closed Principle (OCP)

**1. Extension des formats média sans modification du code existant**

```typescript
// Interface dans le domaine DAM
interface IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean
  validate(file: Buffer): boolean
  process(file: Buffer): ProcessedMedia
}

// Implémentations existantes
class ImageFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType.startsWith('image/');
  }
  
  validate(file: Buffer): boolean { /* validation image */ }
  process(file: Buffer): ProcessedMedia { /* compression, thumbnail */ }
}

class VideoFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType.startsWith('video/');
  }
  
  validate(file: Buffer): boolean { /* validation video */ }
  process(file: Buffer): ProcessedMedia { /* extraction frame */ }
}

// Use case utilisant le polymorphisme
class UploadMediaUseCase {
  constructor(
    private formatHandlers: IMediaFormatHandler[],  // Liste extensible
    private mediaRepository: IMediaRepository
  ) {}
  
  async execute(file: Buffer, fileName: string, mimeType: string): Promise<Media> {
    const handler = this.formatHandlers.find(h => h.canHandle(fileName, mimeType));
    
    if (!handler) throw new Error('Unsupported media format');
    
    handler.validate(file);
    const processed = handler.process(file);
    
    const media = Media.create({ fileName, format: processed.format, ... });
    await this.mediaRepository.save(media);
    return media;
  }
}

// Ajout d'un nouveau format : AUCUNE modification du use case
class AudioFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType.startsWith('audio/');
  }
  
  validate(file: Buffer): boolean { /* validation audio */ }
  process(file: Buffer): ProcessedMedia { /* conversion MP3 */ }
}

// Configuration (dans main.ts ou factory)
const handlers = [
  new ImageFormatHandler(),
  new VideoFormatHandler(),
  new PdfFormatHandler(),
  new AudioFormatHandler()  // Nouveau format ajouté ici
];
const useCase = new UploadMediaUseCase(handlers, mediaRepo);
```

**2. Extension des typologies de produits**

```typescript
// Le système de typologies est lui-même data-driven
// Ajouter une nouvelle typologie = ajouter des données, pas du code

const electronicsTypology = Typology.create({
  name: 'Électronique',
  attributes: [
    AttributeDefinition.create({ key: 'processeur', type: 'STRING', required: true }),
    AttributeDefinition.create({ key: 'ram', type: 'NUMBER', required: true }),
    AttributeDefinition.create({ key: 'batterie', type: 'STRING', required: false })
  ]
});

const textileTypology = Typology.create({
  name: 'Textile',
  attributes: [
    AttributeDefinition.create({ key: 'taille', type: 'ENUM', required: true }),
    AttributeDefinition.create({ key: 'couleur', type: 'STRING', required: true }),
    AttributeDefinition.create({ key: 'matiere', type: 'STRING', required: true })
  ]
});

// Le CreateProductUseCase valide dynamiquement selon la typologie
// Pas besoin de créer une classe par typologie
```

### Éviter les cycles de dépendance (ADP)

**Problème potentiel** : PIM a besoin de savoir quels médias sont liés à un produit, DAM a besoin de connaître les produits pour créer les liens.

**Solution : Event-Driven Architecture via MDM Core**

```
┌──────────┐                    ┌──────────┐
│   PIM    │                    │   DAM    │
│          │                    │          │
│          │                    │          │
└────┬─────┘                    └─────┬────┘
     │                                │
     │ ProductCreatedEvent            │ MediaUploadedEvent
     │                                │
     ▼                                ▼
┌─────────────────────────────────────────┐
│           MDM CORE / EventBus           │
│  - ProductMediaLinkOrchestrator         │
│  - Abonnements aux événements           │
└─────────────────────────────────────────┘
```

**Implémentation** :

```typescript
// Dans MDM Core - définition des interfaces
interface IEventBus {
  publish<T>(event: DomainEvent<T>): void
  subscribe<T>(eventType: string, handler: (event: T) => void): void
}

// PIM n'a pas de dépendance vers DAM
class CreateProductUseCase {
  constructor(
    private productRepository: IProductRepository,
    private eventBus: IEventBus  // Dépend seulement de l'abstraction EventBus
  ) {}
  
  async execute(request: CreateProductRequest): Promise<Product> {
    const product = Product.create(request);
    await this.productRepository.save(product);
    
    this.eventBus.publish(new ProductCreatedEvent(product.id, product.eanCode));
    return product;
  }
}

// DAM n'a pas de dépendance vers PIM
class UploadMediaUseCase {
  constructor(
    private mediaRepository: IMediaRepository,
    private eventBus: IEventBus  // Dépend seulement de l'abstraction EventBus
  ) {}
  
  async execute(file: Buffer, fileName: string): Promise<Media> {
    const { eanCode, skuCode } = this.parseFileName(fileName);
    const media = Media.create({ fileName, eanCode, skuCode });
    await this.mediaRepository.save(media);
    
    this.eventBus.publish(new MediaUploadedEvent(media.id, eanCode, skuCode));
    return media;
  }
}

// MDM Core orchestre la liaison SANS créer de dépendance circulaire
class ProductMediaLinkOrchestrator {
  constructor(
    private eventBus: IEventBus,
    private productFinder: IProductFinder,  // Interface fournie par PIM
    private mediaLinker: IMediaLinker       // Interface fournie par DAM
  ) {
    this.eventBus.subscribe('MediaUploaded', this.handleMediaUploaded.bind(this));
  }
  
  private async handleMediaUploaded(event: MediaUploadedEvent): Promise<void> {
    if (!event.eanCode) return;
    
    const product = await this.productFinder.findByEan(event.eanCode);
    if (!product) {
      console.warn(`Product not found for EAN: ${event.eanCode}`);
      return;
    }
    
    await this.mediaLinker.linkMediaToProduct(event.mediaId, product.id);
  }
}
```

**Résultat** :
- PIM → EventBus (abstraction)
- DAM → EventBus (abstraction)
- MDM Core → PIM interfaces + DAM interfaces
- Pas de cycle : PIM ⇄ DAM est évité

### Utilisation des mocks dans les tests

**1. Test du CreateProductUseCase avec mock du repository**

```typescript
describe('CreateProductUseCase', () => {
  it('should save product with dynamic attributes from typology', async () => {
    // Arrange - Création des mocks
    const mockProductRepo: IProductRepository = {
      save: jest.fn().mockResolvedValue(undefined),
      findByEan: jest.fn()
    };
    
    const mockTypologyRepo: ITypologyRepository = {
      findById: jest.fn().mockResolvedValue(
        Typology.create({
          id: 'typ-1',
          name: 'Électronique',
          attributes: [
            { key: 'processeur', type: 'STRING', required: true },
            { key: 'ram', type: 'NUMBER', required: true }
          ]
        })
      )
    };
    
    const mockEventBus: IEventBus = {
      publish: jest.fn(),
      subscribe: jest.fn()
    };
    
    const useCase = new CreateProductUseCase(
      mockProductRepo,
      mockTypologyRepo,
      mockEventBus
    );
    
    // Act
    const result = await useCase.execute({
      name: 'Laptop',
      eanCode: '1234567890123',
      typologyId: 'typ-1',
      attributes: {
        processeur: 'Intel i7',
        ram: 16
      }
    });
    
    // Assert
    expect(result.name).toBe('Laptop');
    expect(mockProductRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Laptop',
        attributes: expect.objectContaining({
          processeur: 'Intel i7',
          ram: 16
        })
      })
    );
    expect(mockEventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: 'ProductCreated' })
    );
  });
});
```

**2. Test du LinkMediaToProductUseCase avec mock du ProductFinder (fourni par PIM)**

```typescript
describe('LinkMediaToProductUseCase', () => {
  it('should create link when product exists', async () => {
    // Mock de l'interface PIM (pas de dépendance à l'implémentation)
    const mockProductFinder: IProductFinder = {
      findByEan: jest.fn().mockResolvedValue({
        id: 'prod-1',
        eanCode: '1234567890123'
      })
    };
    
    const mockLinkRepo: IProductMediaLinkRepository = {
      save: jest.fn().mockResolvedValue(undefined)
    };
    
    const useCase = new LinkMediaToProductUseCase(
      mockProductFinder,
      mockLinkRepo
    );
    
    // Act
    await useCase.execute({
      mediaId: 'media-1',
      eanCode: '1234567890123',
      skuCode: 'SKU789'
    });
    
    // Assert
    expect(mockProductFinder.findByEan).toHaveBeenCalledWith('1234567890123');
    expect(mockLinkRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        productEan: '1234567890123',
        mediaId: 'media-1',
        skuCode: 'SKU789'
      })
    );
  });
  
  it('should not create link when product does not exist', async () => {
    const mockProductFinder: IProductFinder = {
      findByEan: jest.fn().mockResolvedValue(null)  // Produit introuvable
    };
    
    const mockLinkRepo: IProductMediaLinkRepository = {
      save: jest.fn()
    };
    
    const useCase = new LinkMediaToProductUseCase(
      mockProductFinder,
      mockLinkRepo
    );
    
    // Act & Assert
    await expect(useCase.execute({
      mediaId: 'media-1',
      eanCode: 'UNKNOWN_EAN',
      skuCode: 'SKU789'
    })).rejects.toThrow('Product not found');
    
    expect(mockLinkRepo.save).not.toHaveBeenCalled();
  });
});
```

---

## C3. Découpage en composants (10 pts)

### Proposition d'architecture modulaire

```
mdm-system/
├── modules/
│   ├── mdm-core/                    [Noyau MDM]
│   │   ├── domain/
│   │   │   ├── shared-kernel/       (EanCode, SkuCode, ValueObjects)
│   │   │   └── events/              (DomainEvent, EventBus interfaces)
│   │   ├── application/
│   │   │   └── orchestrators/       (ProductMediaLinkOrchestrator)
│   │   └── infrastructure/
│   │       └── event-bus/           (InMemoryEventBus, RabbitMQEventBus)
│   │
│   ├── pim/                         [Product Information Management]
│   │   ├── domain/
│   │   │   ├── entities/            (Product, Typology, AttributeDefinition)
│   │   │   └── interfaces/          (IProductRepository, ITypologyRepository)
│   │   ├── application/
│   │   │   └── use-cases/           (CreateProduct, UpdateProduct, DefineTypology)
│   │   └── infrastructure/
│   │       ├── repositories/        (MongoProductRepository)
│   │       └── controllers/         (ProductController, TypologyController)
│   │
│   └── dam/                         [Digital Asset Management]
│       ├── domain/
│       │   ├── entities/            (Media, ProductMediaLink)
│       │   ├── interfaces/          (IMediaRepository, IMediaFormatHandler)
│       │   └── value-objects/       (MediaFormat, MediaMetadata)
│       ├── application/
│       │   └── use-cases/           (UploadMedia, LinkMediaToProduct, ProcessMedia)
│       └── infrastructure/
│           ├── repositories/        (MongoMediaRepository)
│           ├── format-handlers/     (ImageHandler, VideoHandler, PdfHandler)
│           ├── storage/             (S3StorageAdapter)
│           └── controllers/         (MediaController)
│
└── shared/
    └── infrastructure/
        ├── database/                (MongoDB connection, migrations)
        ├── auth/                    (JWT middleware, RBAC)
        └── api/                     (Express setup, error handling)
```

### Justification du découpage selon les principes

#### Principes de cohésion

**REP (Reuse/Release Equivalence Principle)**
- **mdm-core/domain/shared-kernel** : Package réutilisable par PIM et DAM, versionné indépendamment
- Exemple : `@mdm/shared-kernel v1.2.0` peut être importé par d'autres systèmes de l'entreprise
- Les ValueObjects (EanCode, SkuCode) sont stables et versionnés ensemble

**CCP (Common Closure Principle)**
- **pim/infrastructure/repositories** : Toutes les classes qui changent quand on modifie l'accès aux données PIM
- **dam/infrastructure/format-handlers** : Tous les gestionnaires de format évoluent ensemble quand on ajoute des fonctionnalités de traitement média
- Si on change la façon dont on parse les noms de fichiers, seul le module DAM est impacté

**CRP (Common Reuse Principle)**
- **Séparation domain / infrastructure** : Le DAM peut importer `pim/domain/interfaces` (IProductFinder) sans embarquer toute l'infrastructure Mongo du PIM
- **Séparation use-cases par module** : Un client qui veut uniquement créer des produits n'importe que `pim/application/use-cases/CreateProduct`, pas tout le DAM

#### Principes de couplage

**ADP (Acyclic Dependencies Principle)**
- **Flux de dépendances** :
  ```
  PIM ──────▶ MDM Core (abstractions)
  DAM ──────▶ MDM Core (abstractions)
  MDM Core ─▶ PIM interfaces + DAM interfaces
  ```
- Pas de dépendance directe PIM ↔ DAM
- Communication via EventBus défini dans MDM Core
- **Exemple** : Le use case `UploadMedia` (DAM) émet un événement, le `ProductMediaLinkOrchestrator` (MDM Core) l'écoute et appelle `IProductFinder` (interface PIM) pour vérifier l'existence du produit

**SDP (Stable Dependencies Principle)**
- **mdm-core/domain/shared-kernel** : Très stable (change rarement), dépendances = 0
- **pim/domain** et **dam/domain** : Stables, dépendent uniquement du shared-kernel
- **pim/application** et **dam/application** : Moyennement stables, dépendent du domain (plus stable)
- **pim/infrastructure** et **dam/infrastructure** : Instables (changent souvent), dépendent de l'application et du domain
- Hiérarchie de stabilité respectée :
  ```
  Shared Kernel (très stable)
       ▲
       │
  Domain Entities (stable)
       ▲
       │
  Use Cases (moyennement stable)
       ▲
       │
  Infrastructure (instable)
  ```

**SAP (Stable Abstractions Principle)**
- **mdm-core/domain** : Composant stable, contient uniquement des abstractions (interfaces, value objects, domain events)
- **pim/domain/interfaces** : Définit IProductRepository, ITypologyRepository (abstractions), pas d'implémentation
- **dam/domain/interfaces** : Définit IMediaRepository, IMediaFormatHandler (abstractions)
- Les implémentations concrètes (MongoProductRepository, S3StorageAdapter) sont dans les modules infrastructure (moins stables)

### Architecture microservices (optionnelle)

Si on veut déployer en microservices :

```
┌─────────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│   PIM Service       │     │   DAM Service       │     │   MDM Core Service  │
│   (Port 3001)       │     │   (Port 3002)       │     │   (Port 3000)       │
│                     │     │                     │     │                     │
│  - Product API      │     │  - Media API        │     │  - EventBus         │
│  - Typology API     │     │  - Upload API       │     │  - Orchestration    │
│  - MongoDB PIM      │     │  - S3 Storage       │     │  - RabbitMQ/Kafka   │
│                     │     │  - MongoDB DAM      │     │                     │
└─────────────────────┘     └─────────────────────┘     └─────────────────────┘
         │                            │                            │
         └────────────────────────────┴────────────────────────────┘
                                      │
                              ┌───────▼────────┐
                              │   API Gateway   │
                              │   (Port 80)     │
                              └─────────────────┘
```

**Avantages** :
- Déploiement indépendant (PIM peut être mis à jour sans toucher au DAM)
- Scalabilité ciblée (scaler uniquement le DAM si beaucoup d'uploads)
- Résilience (panne du DAM n'impacte pas la consultation des produits)

**Inconvénient** :
- Complexité opérationnelle accrue
- Transactions distribuées plus complexes

**Pour cet examen** : Architecture modulaire monolithique suffisante, avec possibilité d'extraire en microservices plus tard grâce au respect des boundaries.
