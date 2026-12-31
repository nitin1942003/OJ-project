import express from 'express';
import { listCatalog, getCatalogProblem } from '../controllers/catalog.js';

const router = express.Router();
router.get('/', listCatalog);
router.get('/:id', getCatalogProblem);
export { router as catalogRouter };
