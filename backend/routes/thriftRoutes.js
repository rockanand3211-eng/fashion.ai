import express from 'express';

const router = express.Router();

// POST /api/thrift/offload
router.post('/offload', (req, res) => {
  const { thriftBag, totalPayout, selectedBrand } = req.body;
  
  console.log(`[Thrift Offload] Received offload request for brand: ${selectedBrand}`);
  console.log(`[Thrift Offload] Items offloaded: ${thriftBag ? thriftBag.length : 0}`);
  console.log(`[Thrift Offload] Total payout authorized: ${totalPayout}`);
  
  // Respond with success
  res.json({
    success: true,
    message: "Thrift offload authorized successfully",
    payout: totalPayout
  });
});

export default router;
