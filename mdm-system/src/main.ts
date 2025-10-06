import express, { Request, Response, NextFunction, Application } from 'express';
import multer from 'multer';
import path from 'path';
import cors from 'cors';
import { ProductController } from '@pim/infrastructure/controllers/product.controller';
import { TypologyController } from '@pim/infrastructure/controllers/typology.controller';
import { MediaController } from '@dam/infrastructure/controllers/media.controller';
import { CreateProductUseCase } from '@pim/application/use-cases/create-product.use-case';
import { UpdateProductUseCase } from '@pim/application/use-cases/update-product.use-case';
import { DefineTypologyUseCase } from '@pim/application/use-cases/define-typology.use-case';
import { UploadMediaUseCase } from '@dam/application/use-cases/upload-media.use-case';
import { LinkMediaToProductUseCase } from '@dam/application/use-cases/link-media-to-product.use-case';
import { InMemoryProductRepository, InMemoryTypologyRepository, ProductFinderAdapter } from '@pim/infrastructure/repositories/in-memory-product.repository';
import { InMemoryMediaRepository, InMemoryProductMediaLinkRepository } from '@dam/infrastructure/repositories/in-memory-media.repository';
import { InMemoryStorageService } from '@dam/infrastructure/storage/in-memory-storage.service';
import { ImageFormatHandler, VideoFormatHandler, PdfFormatHandler, DocumentFormatHandler } from '@dam/infrastructure/format-handlers/media-format-handlers';
import { InMemoryEventBus } from '@mdm-core/infrastructure/event-bus/in-memory-event-bus';
import { ProductMediaLinkOrchestrator } from '@mdm-core/application/orchestrators/product-media-link-orchestrator';
import { authMiddleware } from './shared/infrastructure/auth/auth.middleware';
import { AttributeType } from '@pim/domain/entities/product';

const upload = multer({ storage: multer.memoryStorage() });

export function createApp(): Application {
  const app = express();

  // CORS for web interface
  app.use(cors());
  
  app.use(express.json());
  
  // Serve static files (web interface)
  const publicPath = path.join(__dirname, 'web', 'public');
  app.use(express.static(publicPath));

  const eventBus = new InMemoryEventBus();
  const productRepository = new InMemoryProductRepository();
  const typologyRepository = new InMemoryTypologyRepository();
  const mediaRepository = new InMemoryMediaRepository();
  const linkRepository = new InMemoryProductMediaLinkRepository();
  const storageService = new InMemoryStorageService();

  const formatHandlers = [
    new ImageFormatHandler(),
    new VideoFormatHandler(),
    new PdfFormatHandler(),
    new DocumentFormatHandler()
  ];

  const createProductUseCase = new CreateProductUseCase(
    productRepository,
    typologyRepository,
    eventBus
  );

  const updateProductUseCase = new UpdateProductUseCase(
    productRepository,
    typologyRepository
  );

  const defineTypologyUseCase = new DefineTypologyUseCase(
    typologyRepository
  );

  const uploadMediaUseCase = new UploadMediaUseCase(
    formatHandlers,
    mediaRepository,
    storageService,
    eventBus
  );

  const productFinder = new ProductFinderAdapter(productRepository);

  const linkMediaUseCase = new LinkMediaToProductUseCase(
    productFinder,
    linkRepository,
    eventBus
  );

  const orchestrator = new ProductMediaLinkOrchestrator(
    eventBus,
    linkMediaUseCase
  );

  // Initialize with a default typology with OPTIONAL attributes
  const defaultTypology = {
    name: 'Produit Standard',
    attributeDefinitions: [
      {
        key: 'couleur',
        label: 'Couleur',
        type: AttributeType.STRING,
        required: false
      },
      {
        key: 'taille',
        label: 'Taille',
        type: AttributeType.STRING,
        required: false
      },
      {
        key: 'matiere',
        label: 'Matière',
        type: AttributeType.STRING,
        required: false
      }
    ]
  };

  // Create default typology if none exists
  typologyRepository.findAll().then(typologies => {
    if (typologies.length === 0) {
      defineTypologyUseCase.execute(defaultTypology).then(() => {
        console.log('✅ Typologie par défaut créée (attributs optionnels)');
      }).catch(err => console.error('Error creating default typology:', err));
    }
  });

  const productController = new ProductController(
    createProductUseCase,
    updateProductUseCase,
    productRepository
  );

  const typologyController = new TypologyController(
    defineTypologyUseCase,
    typologyRepository
  );

  const mediaController = new MediaController(
    uploadMediaUseCase,
    mediaRepository,
    linkRepository
  );

  // Root route - serve web interface
  app.get('/', (req: Request, res: Response) => {
    res.sendFile(path.join(__dirname, 'web', 'public', 'index.html'));
  });

  app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.post('/api/typologies', authMiddleware, (req, res, next) =>
    typologyController.defineTypology(req, res, next)
  );

  app.get('/api/typologies', (req, res, next) =>
    typologyController.listTypologies(req, res, next)
  );

  app.get('/api/typologies/:id', (req, res, next) =>
    typologyController.getTypology(req, res, next)
  );

  app.post('/api/products', authMiddleware, (req, res, next) =>
    productController.createProduct(req, res, next)
  );

  app.put('/api/products/:id', authMiddleware, (req, res, next) =>
    productController.updateProduct(req, res, next)
  );

  app.get('/api/products', (req, res, next) =>
    productController.listProducts(req, res, next)
  );

  app.get('/api/products/:id', (req, res, next) =>
    productController.getProduct(req, res, next)
  );

  app.post('/api/media', authMiddleware, upload.single('file'), (req, res, next) =>
    mediaController.uploadMedia(req, res, next)
  );

  app.get('/api/media', (req, res, next) =>
    mediaController.listMedias(req, res, next)
  );

  app.get('/api/media/:id', (req, res, next) =>
    mediaController.getMedia(req, res, next)
  );

  app.get('/api/products/:eanCode/media', (req, res, next) =>
    mediaController.getProductMediaLinks(req, res, next)
  );

  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`MDM System running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
  });
}
