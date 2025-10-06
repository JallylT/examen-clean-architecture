# Architecture Diagram

## Clean Architecture - MDM System

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       FRAMEWORKS & DRIVERS (Couche 4)                        │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────┐  ┌───────────────┐│
│  │  Express    │  │  Multer      │  │  In-Memory DB   │  │  File Storage ││
│  │  (API REST) │  │  (Upload)    │  │                 │  │               ││
│  └─────────────┘  └──────────────┘  └─────────────────┘  └───────────────┘│
└─────────────────────────────────────────────────────────────────────────────┘
                                      ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│                     INTERFACE ADAPTERS (Couche 3)                            │
│  ┌──────────────────────────────────────┐  ┌─────────────────────────────┐ │
│  │  PIM Controllers & Repositories      │  │  DAM Controllers & Repos    │ │
│  │  - ProductController                 │  │  - MediaController          │ │
│  │  - TypologyController                │  │  - InMemoryMediaRepository  │ │
│  │  - InMemoryProductRepository         │  │  - MediaFormatHandlers      │ │
│  │  - InMemoryTypologyRepository        │  │  - InMemoryStorageService   │ │
│  └──────────────────────────────────────┘  └─────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  Auth Middleware                                                      │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│                      APPLICATION / USE CASES (Couche 2)                      │
│  ┌──────────────────────────────────────┐  ┌─────────────────────────────┐ │
│  │  PIM Use Cases                       │  │  DAM Use Cases              │ │
│  │  - CreateProductUseCase              │  │  - UploadMediaUseCase       │ │
│  │  - UpdateProductUseCase              │  │  - LinkMediaToProductUseCase│ │
│  │  - DefineTypologyUseCase             │  │                             │ │
│  └──────────────────────────────────────┘  └─────────────────────────────┘ │
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  MDM Core Orchestration                                               │   │
│  │  - ProductMediaLinkOrchestrator                                       │   │
│  │  - InMemoryEventBus                                                   │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      ↓
┌─────────────────────────────────────────────────────────────────────────────┐
│                       ENTITIES / DOMAIN (Couche 1)                           │
│  ┌──────────────────────────────────────┐  ┌─────────────────────────────┐ │
│  │  PIM Entities                        │  │  DAM Entities               │ │
│  │  - Product                           │  │  - Media                    │ │
│  │  - Typology                          │  │  - ProductMediaLink         │ │
│  │  - AttributeDefinition               │  │  - MediaFormat              │ │
│  └──────────────────────────────────────┘  └─────────────────────────────┘ │
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Shared Kernel                                                        │   │
│  │  - EanCode (Value Object)                                             │   │
│  │  - SkuCode (Value Object)                                             │   │
│  │  - EntityId (Value Object)                                            │   │
│  │  - DomainEvents (ProductCreated, MediaUploaded, ProductMediaLinked)  │   │
│  │  - IEventBus (Interface)                                              │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘


## Flux de données : Upload média avec liaison automatique

┌─────────┐
│  USER   │
└────┬────┘
     │ POST /api/media + file: "EAN1234567890123_SKU789_front.jpg"
     ▼
┌──────────────────┐
│ MediaController  │ (Couche 3 - Interface Adapter)
└────┬─────────────┘
     │ uploadMediaUseCase.execute({ file, fileName, mimeType })
     ▼
┌─────────────────────┐
│ UploadMediaUseCase  │ (Couche 2 - Application)
└────┬────────────────┘
     │ 1. Parse fileName → extract EAN, SKU, linkType
     │ 2. Validate format (ImageFormatHandler)
     │ 3. Upload to storage
     │ 4. Create Media entity
     │ 5. mediaRepository.save(media)
     │ 6. eventBus.publish(MediaUploadedEvent)
     ▼
┌─────────────────────────────────┐
│ InMemoryEventBus                │ (Couche 2 - Infrastructure MDM Core)
└────┬────────────────────────────┘
     │ Dispatch MediaUploadedEvent
     ▼
┌──────────────────────────────────────┐
│ ProductMediaLinkOrchestrator         │ (Couche 2 - MDM Core)
└────┬─────────────────────────────────┘
     │ handleMediaUploaded(event)
     │ 1. Extract eanCode from event
     │ 2. productFinder.findByEan(eanCode)
     ▼
┌─────────────────────────────┐
│ IProductFinder              │ (Couche 2 - Interface PIM)
│ (InMemoryProductRepository) │ (Couche 3 - Implémentation)
└────┬────────────────────────┘
     │ Return Product or null
     ▼
┌──────────────────────────────────────┐
│ ProductMediaLinkOrchestrator         │
└────┬─────────────────────────────────┘
     │ 3. If product exists:
     │    linkMediaUseCase.execute({ mediaId, eanCode, skuCode })
     ▼
┌──────────────────────────────┐
│ LinkMediaToProductUseCase    │ (Couche 2 - Application DAM)
└────┬─────────────────────────┘
     │ 1. Create ProductMediaLink entity
     │ 2. linkRepository.save(link)
     │ 3. eventBus.publish(ProductMediaLinkedEvent)
     ▼
┌────────────────────────────┐
│ ProductMediaLink Created   │ (Couche 1 - Entity)
└────────────────────────────┘


## Dépendances entre modules (ADP - Pas de cycles)

         ┌─────────────┐
         │  MDM Core   │ (EventBus, Shared Kernel)
         └──────┬──────┘
                │
        ┌───────┴────────┐
        │                │
        ▼                ▼
   ┌────────┐       ┌────────┐
   │  PIM   │       │  DAM   │
   └────────┘       └────────┘

PIM ne connaît pas DAM ✓
DAM ne connaît pas PIM ✓
MDM Core orchestre via interfaces ✓


## Application des principes SOLID

┌────────────────────────────────────────────────────────────────────────┐
│  SRP (Single Responsibility Principle)                                 │
│  - Product : Règles métier produit                                     │
│  - IProductRepository : Abstraction persistance                        │
│  - InMemoryProductRepository : Implémentation stockage                 │
│  - CreateProductUseCase : Orchestration création                       │
│  - ProductController : Adaptation HTTP                                 │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│  OCP (Open/Closed Principle)                                           │
│  - Nouveaux formats média : créer nouveau IMediaFormatHandler          │
│  - Nouvelles typologies : configuration data-driven, pas de code       │
│  - Extension via interfaces, pas de modification du code existant      │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│  LSP (Liskov Substitution Principle)                                   │
│  - Tous les handlers implémentent IMediaFormatHandler                  │
│  - Interchangeables dans UploadMediaUseCase                            │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│  ISP (Interface Segregation Principle)                                 │
│  - IProductRepository : findById, findByEan, save, findAll             │
│  - IProductFinder : findByEan seulement                                │
│  - DAM n'implémente que IProductFinder, pas tout IProductRepository    │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│  DIP (Dependency Inversion Principle)                                  │
│  - Use Cases dépendent d'interfaces (IProductRepository)               │
│  - Implémentations injectées au runtime                                │
│  - Testabilité : mocks faciles à créer                                 │
└────────────────────────────────────────────────────────────────────────┘
```
