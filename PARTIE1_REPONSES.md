# Partie 1 - Questions de compréhension

## Q1. Rôle de l'architecte (2 pts)

Le rôle de l'architecte logiciel va au-delà du code car il doit :
- Prendre des décisions structurelles qui impactent l'évolution du système
- Garantir que le système reste maintenable, testable et évolutif

**Exemples concrets** :
1. **Choix de découplage des bases de données** : Décider de séparer les schémas de base de données par domaine métier (ex: PIM et DAM avec leurs propres BD) permet d'évoluer indépendamment et facilite la maintenance à long terme.

2. **Définition des boundaries entre modules** : Établir des contrats clairs (interfaces) entre les sous-systèmes empêche les dépendances circulaires et permet de remplacer des composants sans impacter l'ensemble du système.

---

## Q2. Principes SOLID (10 pts)

### S - Single Responsibility Principle

**Définition** : Une classe ne doit avoir qu'une seule raison de changer, c'est-à-dire qu'elle ne doit avoir qu'une seule responsabilité.

**Violation** :
```typescript
class ProductManager {
  createProduct(data: any) { /* logique métier */ }
  saveToDatabase(product: Product) { /* accès BD */ }
  sendEmailNotification(product: Product) { /* notification */ }
  generatePdfReport(product: Product) { /* génération rapport */ }
}
```

**Refactorisation** :
```typescript
class ProductService {
  createProduct(data: any): Product { /* logique métier uniquement */ }
}

class ProductRepository {
  save(product: Product): void { /* accès BD */ }
}

class NotificationService {
  notifyProductCreated(product: Product): void { /* notification */ }
}

class ReportGenerator {
  generateProductPdf(product: Product): void { /* génération rapport */ }
}
```

---

### O - Open/Closed Principle

**Définition** : Les entités logicielles doivent être ouvertes à l'extension mais fermées à la modification.

**Violation** :
```typescript
class MediaProcessor {
  process(media: Media) {
    if (media.type === 'IMAGE') {
      // traitement image
    } else if (media.type === 'VIDEO') {
      // traitement vidéo
    } else if (media.type === 'PDF') {
      // traitement PDF
    }
    // Ajout d'un nouveau type = modification de la classe
  }
}
```

**Refactorisation** :
```typescript
interface IMediaHandler {
  canHandle(media: Media): boolean;
  process(media: Media): void;
}

class ImageHandler implements IMediaHandler {
  canHandle(media: Media): boolean { return media.type === 'IMAGE'; }
  process(media: Media): void { /* traitement image */ }
}

class VideoHandler implements IMediaHandler {
  canHandle(media: Media): boolean { return media.type === 'VIDEO'; }
  process(media: Media): void { /* traitement vidéo */ }
}

class MediaProcessor {
  constructor(private handlers: IMediaHandler[]) {}
  
  process(media: Media) {
    const handler = this.handlers.find(h => h.canHandle(media));
    if (handler) handler.process(media);
  }
  // Ajout d'un nouveau type = nouvelle classe handler, pas de modification ici
}
```

---

### L - Liskov Substitution Principle

**Définition** : Les objets d'une classe dérivée doivent pouvoir remplacer les objets de la classe de base sans altérer le comportement du programme.

**Violation** :
```typescript
class Product {
  setPrice(price: number): void {
    if (price < 0) throw new Error('Invalid price');
    this.price = price;
  }
}

class FreeProduct extends Product {
  setPrice(price: number): void {
    throw new Error('Free products cannot have a price');
    // Viole LSP : comportement inattendu pour le code utilisant Product
  }
}
```

**Refactorisation** :
```typescript
abstract class Product {
  abstract canHavePrice(): boolean;
  protected price: number = 0;
  
  setPrice(price: number): void {
    if (!this.canHavePrice()) return;
    if (price < 0) throw new Error('Invalid price');
    this.price = price;
  }
}

class PaidProduct extends Product {
  canHavePrice(): boolean { return true; }
}

class FreeProduct extends Product {
  canHavePrice(): boolean { return false; }
  // Comportement cohérent, pas d'exception inattendue
}
```

---

### I - Interface Segregation Principle

**Définition** : Les clients ne doivent pas être forcés de dépendre d'interfaces qu'ils n'utilisent pas.

**Violation** :
```typescript
interface IProductRepository {
  findById(id: string): Product;
  findAll(): Product[];
  save(product: Product): void;
  delete(id: string): void;
  exportToCsv(): string;
  importFromCsv(csv: string): void;
  generateAnalytics(): Report;
}

// Un simple service de lecture est forcé d'implémenter tout
class ProductReader implements IProductRepository {
  findById(id: string): Product { /* OK */ }
  findAll(): Product[] { /* OK */ }
  save(product: Product): void { throw new Error('Not supported'); }
  delete(id: string): void { throw new Error('Not supported'); }
  exportToCsv(): string { throw new Error('Not supported'); }
  importFromCsv(csv: string): void { throw new Error('Not supported'); }
  generateAnalytics(): Report { throw new Error('Not supported'); }
}
```

**Refactorisation** :
```typescript
interface IProductReader {
  findById(id: string): Product;
  findAll(): Product[];
}

interface IProductWriter {
  save(product: Product): void;
  delete(id: string): void;
}

interface IProductExporter {
  exportToCsv(): string;
  importFromCsv(csv: string): void;
}

interface IProductAnalytics {
  generateAnalytics(): Report;
}

class ProductReader implements IProductReader {
  findById(id: string): Product { /* OK */ }
  findAll(): Product[] { /* OK */ }
  // Seulement ce qui est nécessaire
}
```

---

### D - Dependency Inversion Principle

**Définition** : Les modules de haut niveau ne doivent pas dépendre des modules de bas niveau. Les deux doivent dépendre d'abstractions.

**Violation** :
```typescript
class MySQLProductRepository {
  save(product: Product): void { /* MySQL specific */ }
}

class CreateProductUseCase {
  private repository = new MySQLProductRepository(); // Dépendance directe
  
  execute(data: any): Product {
    const product = new Product(data);
    this.repository.save(product);
    return product;
  }
}
```

**Refactorisation** :
```typescript
interface IProductRepository {
  save(product: Product): void;
}

class MySQLProductRepository implements IProductRepository {
  save(product: Product): void { /* MySQL specific */ }
}

class CreateProductUseCase {
  constructor(private repository: IProductRepository) {} // Injection d'abstraction
  
  execute(data: any): Product {
    const product = new Product(data);
    this.repository.save(product);
    return product;
  }
}

// Utilisation
const repository = new MySQLProductRepository();
const useCase = new CreateProductUseCase(repository);
```

---

## Q3. Principes de composants (6 pts)

### Principes de cohésion :

**REP (Reuse/Release Equivalence Principle)** : Les classes réutilisables doivent être regroupées dans des composants versionnés ensemble.
- Situation : Dans le MDM, regrouper toutes les entités et règles métier du PIM dans un package `@mdm/pim-core` versionné permet aux autres systèmes de l'entreprise de réutiliser ces définitions de produits de manière stable.

**CCP (Common Closure Principle)** : Les classes qui changent pour les mêmes raisons doivent être dans le même composant.
- Situation : Tous les gestionnaires de formats média (ImageHandler, VideoHandler, PdfHandler) sont regroupés dans le composant DAM car ils évoluent ensemble quand on ajoute de nouvelles fonctionnalités de traitement média.

**CRP (Common Reuse Principle)** : Ne pas forcer un composant à dépendre de choses qu'il n'utilise pas.
- Situation : Séparer le module `@mdm/pim-entities` (entités métier uniquement) du module `@mdm/pim-infrastructure` (repositories, BD) permet au DAM d'importer uniquement les entités sans embarquer toute l'infrastructure PIM.

### Principes de couplage :

**ADP (Acyclic Dependencies Principle)** : Empêcher les cycles entre modules.
- Situation : Dans l'architecture microservices MDM, le PIM ne doit pas appeler directement le DAM et vice versa. La communication passe par un EventBus ou un MDM Core qui orchestre, évitant ainsi les dépendances circulaires.

**SDP (Stable Dependencies Principle)** : Dépendre de composants plus stables que soi.
- Situation : Les modules PIM et DAM dépendent tous deux du module `@mdm/shared-kernel` qui contient les types de base (EntityId, ValueObject). Ce kernel est très stable (change rarement) tandis que PIM et DAM évoluent plus fréquemment.

**SAP (Stable Abstractions Principle)** : Les composants stables doivent être abstraits.
- Situation : Le module `@mdm/core-interfaces` est très stable et contient uniquement des interfaces (`IProductRepository`, `IMediaRepository`). Les implémentations concrètes (MongoDB, PostgreSQL) sont dans des modules moins stables qui peuvent changer sans impacter le core.

---

## Q4. Règles de dépendance (4 pts)

La **règle des dépendances** dans la Clean Architecture stipule que :
- Les dépendances doivent pointer **vers l'intérieur** (des couches externes vers les couches internes)
- Les couches internes (Entités, Use Cases) ne doivent **jamais** connaître les couches externes (Controllers, DB, UI)

**"Les détails dépendent des abstractions"** signifie que :
- Les **détails d'implémentation** (frameworks, BD, API REST, UI) sont dans les couches externes
- Le **cœur métier** (règles business, entités) est dans les couches internes et définit des **abstractions** (interfaces)
- Les détails (repositories concrets, controllers) **implémentent** ces abstractions

**Pourquoi pas l'inverse ?**
Si les abstractions dépendaient des détails :
- Changer de framework/BD forcerait à modifier le cœur métier
- Les tests seraient impossibles sans infrastructure complète
- Le code métier serait couplé à des choix techniques temporaires
- La réutilisation du domaine dans d'autres contextes serait impossible

**Exemple** : Le use case `CreateProduct` définit l'interface `IProductRepository`. Les implémentations `MongoProductRepository` ou `PostgreSQLProductRepository` dépendent de cette interface, pas l'inverse. On peut changer de BD sans toucher au use case.

---

## Q5. Tests et Clean Architecture (8 pts)

### Stratégie de tests par couche :

**1. Couche Entités (Domain)**
- **Type de tests** : Tests unitaires purs (pas de dépendances)
- **Ce qu'on teste** : Logique métier, règles de validation, invariants
- **Exemple** : Tester qu'un Product ne peut pas avoir un prix négatif, qu'un Media doit avoir un format valide
```typescript
test('Product should reject negative price', () => {
  const product = new Product({ name: 'Test', price: -10 });
  expect(() => product.validate()).toThrow('Price cannot be negative');
});
```

**2. Couche Use Cases (Application)**
- **Type de tests** : Tests unitaires avec mocks des repositories
- **Ce qu'on teste** : Orchestration, flux métier, appel aux repositories
- **Exemple** : Tester le use case CreateProduct avec un mock du repository
```typescript
test('CreateProduct should save product to repository', async () => {
  const mockRepo = { save: jest.fn() };
  const useCase = new CreateProductUseCase(mockRepo);
  
  await useCase.execute({ name: 'Product1', price: 100 });
  
  expect(mockRepo.save).toHaveBeenCalledWith(expect.objectContaining({
    name: 'Product1',
    price: 100
  }));
});
```

**3. Couche Adaptateurs (Interface Adapters)**
- **Type de tests** : Tests d'intégration avec base de données de test / API mock
- **Ce qu'on teste** : Mappage des données, communication avec l'infrastructure
- **Exemple** : Tester que le MongoProductRepository sauvegarde et récupère correctement
```typescript
test('MongoProductRepository should persist and retrieve product', async () => {
  const repo = new MongoProductRepository(testDbConnection);
  const product = new Product({ id: '123', name: 'Test' });
  
  await repo.save(product);
  const retrieved = await repo.findById('123');
  
  expect(retrieved.name).toBe('Test');
});
```

**4. Couche Frameworks & Drivers (Infrastructure)**
- **Type de tests** : Tests end-to-end / tests API
- **Ce qu'on teste** : Routes HTTP, authentification, validation des entrées
- **Exemple** : Tester l'endpoint POST /products
```typescript
test('POST /products should create product and return 201', async () => {
  const response = await request(app)
    .post('/products')
    .send({ name: 'Product1', price: 100 })
    .set('Authorization', 'Bearer valid-token');
  
  expect(response.status).toBe(201);
  expect(response.body.name).toBe('Product1');
});
```

### Comment limiter les tests fragiles :

1. **Tester le comportement, pas l'implémentation** : Ne pas tester les détails internes (méthodes privées), seulement les contrats publics

2. **Utiliser des interfaces pour les dépendances** : Permet de mocker facilement sans dépendre des implémentations concrètes

3. **Isoler les tests de l'infrastructure** : Base de données en mémoire ou conteneurs Docker éphémères pour les tests d'intégration

4. **Éviter les tests couplés à l'ordre d'exécution** : Chaque test doit être indépendant et pouvoir s'exécuter seul

5. **Pyramide de tests** : Beaucoup de tests unitaires (rapides, fiables), moins de tests d'intégration, peu de tests E2E (lents, fragiles)

6. **Builders/Factories pour les données de test** : Créer des helpers pour générer des données cohérentes plutôt que de les dupliquer
```typescript
class ProductBuilder {
  private data = { name: 'Default', price: 100 };
  
  withName(name: string) { this.data.name = name; return this; }
  withPrice(price: number) { this.data.price = price; return this; }
  build() { return new Product(this.data); }
}
```
