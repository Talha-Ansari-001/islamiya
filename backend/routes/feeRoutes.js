import { Router } from 'express';
import {
  getClassFeeStructures,
  updateClassFeeStructure,
  getStudentFeeLedgers,
  upsertStudentFeeLedger,
  getStudentsByClass,
  getStudentFeeLedger,
  collectFeePayment,
  getFeeReceiptById,
  getFeeReceiptsByStudent,
  getNextReceiptNumber,
  getReceiptHistory,
  voidReceiptEntry,
} from '../controllers/feeController.js';

const router = Router();

// -----------------------------------------------------------------------------
// Class Fee Structures Endpoints
// -----------------------------------------------------------------------------
router.get('/structures', getClassFeeStructures);
router.put('/structures/:id', updateClassFeeStructure);

// -----------------------------------------------------------------------------
// Student Fee Ledgers Endpoints
// -----------------------------------------------------------------------------
router.get('/students', getStudentFeeLedgers);
router.get('/students-by-class', getStudentsByClass);
router.get('/student-ledger/:student_id', getStudentFeeLedger);
router.put('/student/:student_id', upsertStudentFeeLedger);
router.put('/students/:student_id', upsertStudentFeeLedger);

// -----------------------------------------------------------------------------
// Fee Collection & Receipts Endpoints
// -----------------------------------------------------------------------------

// POST /api/fees/collect
router.post('/collect', collectFeePayment);

// =============================================================================
// 👉 SPECIFIC PATHS MUST COME BEFORE PARAMETERIZED PATHS (/:id)
// =============================================================================

// GET /api/fees/receipts/history
router.get('/receipts/history', getReceiptHistory);

// POST /api/fees/receipts/:id/void
router.post('/receipts/:id/void', voidReceiptEntry);

// -----------------------------------------------------------------------------
// Parameterized Receipt Routes (Must stay BELOW specific paths)
// -----------------------------------------------------------------------------

// GET /api/fees/receipt/:receipt_id
router.get('/receipt/:receipt_id', getFeeReceiptById);

// GET /api/fees/receipts/student/:student_id
router.get('/receipts/student/:student_id', getFeeReceiptsByStudent);

// GET /api/fees/next-receipt-no
router.get('/next-receipt-no', getNextReceiptNumber);

export default router;