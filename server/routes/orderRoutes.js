const express = require('express');
const router = express.Router();
const { commitPurchase } = require('../controllers/orderController');

// POST /api/orders/commit
router.post('/commit', commitPurchase);

module.exports = router;
