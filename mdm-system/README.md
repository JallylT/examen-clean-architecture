# MDM System - Partie 3 : Implémentation

## Vue d'ensemble

Ce projet implémente un système MDM (Master Data Management) avec deux sous-systèmes :
- **PIM** (Product Information Management) : Gestion des produits avec typologies dynamiques
- **DAM** (Digital Asset Management) : Gestion des médias avec liaison automatique aux produits

## Architecture

Le projet suit les principes de la **Clean Architecture** avec 4 couches :

```
src/
├── modules/
│   ├── mdm-core/                    # Noyau MDM
│   │   ├── domain/
│   │   │   ├── shared-kernel/       # Value Objects partagés (EanCode, SkuCode, EntityId)
│   │   │   └── events/              # Événements domaine (EventBus, DomainEvent)
│   │   ├── application/
│   │   │   └── orchestrators/       # Orchestration PIM-DAM (ProductMediaLinkOrchestrator)
│   │   └── infrastructure/
│   │       └── event-bus/           # Implémentation EventBus (InMemoryEventBus)
│   │
│   ├── pim/                         # Product Information Management
│   │   ├── domain/
│   │   │   ├── entities/            # Entités (Product, Typology, AttributeDefinition)
│   │   │   └── interfaces/          # Interfaces repositories (IProductRepository, ITypologyRepository)
│   │   ├── application/
│   │   │   └── use-cases/           # Use Cases (CreateProduct, UpdateProduct, DefineTypology)
│   │   └── infrastructure/
│   │       ├── repositories/        # Implémentations (InMemoryProductRepository)
│   │       └── controllers/         # API REST (ProductController, TypologyController)
│   │
│   └── dam/                         # Digital Asset Management
│       ├── domain/
│       │   ├── entities/            # Entités (Media, ProductMediaLink, MediaFormat)
│       │   └── interfaces/          # Interfaces (IMediaRepository, IMediaFormatHandler)
│       ├── application/
│       │   └── use-cases/           # Use Cases (UploadMedia, LinkMediaToProduct)
│       └── infrastructure/
│           ├── repositories/        # Implémentations (InMemoryMediaRepository)
│           ├── format-handlers/     # Handlers extensibles (ImageHandler, VideoHandler, PdfHandler)
│           ├── storage/             # Service de stockage (InMemoryStorageService)
│           └── controllers/         # API REST (MediaController)
│
└── shared/
    └── infrastructure/
        └── auth/                    # Authentification (authMiddleware)
```

## Installation

```bash
cd mdm-system
npm install
```

## Lancement

### Mode développement
```bash
npm run dev
```

### Mode production
```bash
npm run build
npm start
```

Le serveur démarre sur `http://localhost:3000`

## Tests

```bash
npm test
npm run test:watch
```

## API Endpoints

### Authentification

Toutes les routes POST/PUT nécessitent un token Bearer :
- Header : `Authorization: Bearer admin-token`
- Tokens acceptés : `admin-token`, `user-token`

### Typologies (PIM)

#### Créer une typologie
```bash
POST /api/typologies
Authorization: Bearer admin-token
Content-Type: application/json

{
  "name": "Électronique",
  "attributeDefinitions": [
    {
      "key": "processeur",
      "label": "Processeur",
      "type": "STRING",
      "required": true
    },
    {
      "key": "ram",
      "label": "RAM (GB)",
      "type": "NUMBER",
      "required": true
    },
    {
      "key": "batterie",
      "label": "Batterie",
      "type": "STRING",
      "required": false
    }
  ]
}
```

#### Lister les typologies
```bash
GET /api/typologies
```

#### Obtenir une typologie
```bash
GET /api/typologies/:id
```

### Produits (PIM)

#### Créer un produit
```bash
POST /api/products
Authorization: Bearer admin-token
Content-Type: application/json

{
  "eanCode": "1234567890123",
  "name": "Laptop Dell XPS 15",
  "typologyId": "<typology-id>",
  "attributes": {
    "processeur": "Intel Core i7-12700H",
    "ram": 16,
    "batterie": "86Wh"
  }
}
```

#### Mettre à jour un produit
```bash
PUT /api/products/:id
Authorization: Bearer admin-token
Content-Type: application/json

{
  "name": "Laptop Dell XPS 15 (Updated)",
  "attributes": {
    "processeur": "Intel Core i9-12900H",
    "ram": 32
  }
}
```

#### Lister les produits
```bash
GET /api/products
```

#### Obtenir un produit
```bash
GET /api/products/:id
```

### Médias (DAM)

#### Upload un média
```bash
POST /api/media
Authorization: Bearer admin-token
Content-Type: multipart/form-data

file: <fichier>
```

**Exemple avec cURL :**
```bash
curl -X POST http://localhost:3000/api/media \
  -H "Authorization: Bearer admin-token" \
  -F "file=@EAN1234567890123_SKU789_front.jpg"
```

**Parsing automatique du nom de fichier :**
- Format : `EAN<13-digits>_SKU<code>_<link-type>.<ext>`
- Exemple : `EAN1234567890123_SKU789_front.jpg`
  - eanCode : `1234567890123`
  - skuCode : `789`
  - linkType : `front`

#### Lister les médias
```bash
GET /api/media
GET /api/media?eanCode=1234567890123
```

#### Obtenir un média
```bash
GET /api/media/:id
```

#### Obtenir les liens média-produit
```bash
GET /api/products/:eanCode/media
```

## Exemples de scénarios complets

### Scénario 1 : Créer une typologie et un produit

```bash
# 1. Créer la typologie "Électronique"
curl -X POST http://localhost:3000/api/typologies \
  -H "Authorization: Bearer admin-token" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Électronique",
    "attributeDefinitions": [
      {"key": "processeur", "label": "Processeur", "type": "STRING", "required": true},
      {"key": "ram", "label": "RAM", "type": "NUMBER", "required": true}
    ]
  }'

# Réponse : {"id": "typ-123...", "name": "Électronique", ...}

# 2. Créer un produit de type Électronique
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer admin-token" \
  -H "Content-Type: application/json" \
  -d '{
    "eanCode": "1234567890123",
    "name": "Laptop Dell XPS 15",
    "typologyId": "typ-123...",
    "attributes": {
      "processeur": "Intel i7",
      "ram": 16
    }
  }'

# 3. Lister les produits
curl http://localhost:3000/api/products
```

### Scénario 2 : Upload média avec liaison automatique

```bash
# 1. Upload un média avec EAN dans le nom
curl -X POST http://localhost:3000/api/media \
  -H "Authorization: Bearer admin-token" \
  -F "file=@EAN1234567890123_SKU789_front.jpg"

# Le système :
# - Parse le nom : eanCode=1234567890123, skuCode=789, linkType=front
# - Enregistre le média
# - Émet l'événement MediaUploadedEvent
# - L'orchestrateur détecte l'événement
# - Vérifie si le produit EAN1234567890123 existe
# - Crée automatiquement le lien ProductMediaLink

# 2. Vérifier les liens créés
curl http://localhost:3000/api/products/1234567890123/media
```

## Principes Clean Architecture appliqués

### 1. Dependency Inversion Principle (DIP)

Les use cases dépendent d'interfaces, pas d'implémentations :

```typescript
// Use Case dépend de l'interface
class CreateProductUseCase {
  constructor(
    private productRepository: IProductRepository,  // Interface
    private typologyRepository: ITypologyRepository // Interface
  ) {}
}

// L'implémentation est injectée au runtime
const repository = new InMemoryProductRepository(); // ou MongoProductRepository
const useCase = new CreateProductUseCase(repository, ...);
```

### 2. Open/Closed Principle (OCP)

**Ajout de nouveaux formats média sans modification du code existant :**

```typescript
// Ajouter un nouveau format : créer un nouveau handler
class AudioFormatHandler implements IMediaFormatHandler {
  canHandle(fileName: string, mimeType: string): boolean {
    return mimeType.startsWith('audio/');
  }
  // ... implémentation
}

// Injecter le nouveau handler
const handlers = [
  new ImageFormatHandler(),
  new VideoFormatHandler(),
  new AudioFormatHandler()  // Nouveau format ajouté
];
const useCase = new UploadMediaUseCase(handlers, ...);
```

**Ajout de nouvelles typologies de produits :**
- Les typologies sont data-driven
- Pas besoin de modifier le code pour ajouter une typologie
- Il suffit de créer une nouvelle définition via l'API

### 3. Acyclic Dependencies Principle (ADP)

**Éviter les dépendances circulaires PIM ↔ DAM :**

```
PIM → EventBus (abstraction)
DAM → EventBus (abstraction)
MDM Core → PIM interfaces + DAM interfaces

Pas de dépendance directe entre PIM et DAM
```

Le `ProductMediaLinkOrchestrator` écoute les événements et coordonne :

```typescript
// DAM émet un événement après upload
this.eventBus.publish(new MediaUploadedEvent(mediaId, eanCode, skuCode));

// L'orchestrateur (MDM Core) écoute et crée le lien
eventBus.subscribe('MediaUploaded', async (event) => {
  const product = await productFinder.findByEan(event.eanCode);
  if (product) {
    await linkMediaUseCase.execute(...);
  }
});
```

### 4. Single Responsibility Principle (SRP)

Chaque classe a une seule responsabilité :
- `Product` : Entité métier, règles de validation
- `IProductRepository` : Abstraction de persistance
- `InMemoryProductRepository` : Implémentation en mémoire
- `CreateProductUseCase` : Orchestration de création de produit
- `ProductController` : Adaptation HTTP → Use Case

## Tests

### Tests unitaires des Use Cases

Les tests utilisent des **mocks** pour isoler la logique métier :

```typescript
describe('CreateProductUseCase', () => {
  it('should create product with valid attributes', async () => {
    const mockRepo: IProductRepository = {
      save: jest.fn().mockResolvedValue(undefined),
      findByEan: jest.fn().mockResolvedValue(null)
    };
    
    const useCase = new CreateProductUseCase(mockRepo, ...);
    const result = await useCase.execute({...});
    
    expect(mockRepo.save).toHaveBeenCalled();
  });
});
```

Lancer les tests :
```bash
npm test
```

Résultat attendu :
```
PASS  src/modules/pim/application/use-cases/__tests__/create-product.use-case.test.ts
PASS  src/modules/dam/application/use-cases/__tests__/upload-media.use-case.test.ts
PASS  src/modules/dam/application/use-cases/__tests__/link-media-to-product.use-case.test.ts

Test Suites: 3 passed, 3 total
Tests:       8 passed, 8 total
```

## Sécurité

### Authentification simple (JWT simulé)

Pour simplifier, l'authentification utilise des tokens statiques :
- `admin-token` : Accès complet (création, modification)
- `user-token` : Accès complet (dans ce prototype)

En production, il faudrait :
- JWT réels avec vérification de signature
- RBAC (Role-Based Access Control) avec rôles granulaires
- Gestion des refresh tokens
- Rate limiting

### Exemple d'amélioration RBAC

```typescript
// Définir les permissions par rôle
const permissions = {
  admin: ['product:create', 'product:update', 'product:delete', 'typology:create'],
  user: ['product:read', 'media:upload', 'media:read']
};

// Middleware de vérification
function requirePermission(permission: string) {
  return (req, res, next) => {
    if (!req.user.permissions.includes(permission)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}

// Utilisation
app.post('/api/products', authMiddleware, requirePermission('product:create'), ...);
```

## Déploiement (Stratégie proposée)

### Architecture microservices avec Docker

```yaml
# docker-compose.yml
version: '3.8'

services:
  pim-service:
    build: ./pim
    ports:
      - "3001:3000"
    environment:
      - DATABASE_URL=mongodb://mongo:27017/pim
      - EVENT_BUS_URL=amqp://rabbitmq:5672
    depends_on:
      - mongo
      - rabbitmq

  dam-service:
    build: ./dam
    ports:
      - "3002:3000"
    environment:
      - DATABASE_URL=mongodb://mongo:27017/dam
      - EVENT_BUS_URL=amqp://rabbitmq:5672
      - STORAGE_PROVIDER=s3
      - S3_BUCKET=mdm-media
    depends_on:
      - mongo
      - rabbitmq

  mdm-core-service:
    build: ./mdm-core
    ports:
      - "3000:3000"
    environment:
      - EVENT_BUS_URL=amqp://rabbitmq:5672
      - PIM_SERVICE_URL=http://pim-service:3000
      - DAM_SERVICE_URL=http://dam-service:3000
    depends_on:
      - rabbitmq

  mongo:
    image: mongo:7
    volumes:
      - mongo-data:/data/db

  rabbitmq:
    image: rabbitmq:3-management
    ports:
      - "15672:15672"

volumes:
  mongo-data:
```

### Pipeline CI/CD (GitHub Actions)

```yaml
# .github/workflows/ci-cd.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm test

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: docker build -t mdm-system:${{ github.sha }} .
      - run: docker push mdm-system:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: kubectl set image deployment/mdm-system mdm-system=mdm-system:${{ github.sha }}
```

### Déploiement Kubernetes

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: pim-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: pim
  template:
    metadata:
      labels:
        app: pim
    spec:
      containers:
      - name: pim
        image: mdm-pim:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: mdm-secrets
              key: database-url
```

## Évolutions possibles

### 1. Persistence avec base de données réelle

Remplacer `InMemoryRepository` par `MongoProductRepository` :

```typescript
import { MongoClient } from 'mongodb';

class MongoProductRepository implements IProductRepository {
  constructor(private client: MongoClient) {}
  
  async save(product: Product): Promise<void> {
    await this.client.db('mdm').collection('products').insertOne({
      id: product.id.value,
      eanCode: product.eanCode.value,
      name: product.name,
      attributes: product.attributes
    });
  }
  
  async findByEan(ean: EanCode): Promise<Product | null> {
    const doc = await this.client.db('mdm')
      .collection('products')
      .findOne({ eanCode: ean.value });
    
    return doc ? this.mapToProduct(doc) : null;
  }
}
```

### 2. Event Bus avec RabbitMQ/Kafka

```typescript
class RabbitMQEventBus implements IEventBus {
  constructor(private connection: amqp.Connection) {}
  
  async publish<T>(event: DomainEvent<T>): Promise<void> {
    const channel = await this.connection.createChannel();
    await channel.assertExchange('mdm-events', 'topic');
    channel.publish(
      'mdm-events',
      event.eventType,
      Buffer.from(JSON.stringify(event))
    );
  }
  
  async subscribe<T>(eventType: string, handler: EventHandler<T>): Promise<void> {
    const channel = await this.connection.createChannel();
    await channel.assertQueue(eventType);
    channel.consume(eventType, async (msg) => {
      const event = JSON.parse(msg.content.toString());
      await handler(event);
      channel.ack(msg);
    });
  }
}
```

### 3. Stockage S3 pour les médias

```typescript
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

class S3StorageService implements IStorageService {
  constructor(private s3Client: S3Client, private bucket: string) {}
  
  async upload(file: Buffer, fileName: string): Promise<string> {
    await this.s3Client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: fileName,
      Body: file
    }));
    
    return `https://${this.bucket}.s3.amazonaws.com/${fileName}`;
  }
}
```

## Conclusion

Ce projet démontre :
-  Respect de la Clean Architecture (4 couches séparées)
-  Application de SOLID (DIP, OCP, SRP, ISP, LSP)
-  Principes de composants (ADP, CCP, CRP)
-  Extensibilité (nouveaux formats média, nouvelles typologies)
-  Testabilité (use cases testés avec mocks)
-  API REST fonctionnelle et documentée
-  Authentification basique
-  Architecture event-driven (découplage PIM/DAM)
