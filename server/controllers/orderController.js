const db = require('../config/db');

exports.commitPurchase = async (req, res) => {
  const { userId, cart, total } = req.body;

  if (!userId || !cart || !Array.isArray(cart) || cart.length === 0 || total === undefined) {
    return res.status(400).json({ message: 'Invalid purchase data.' });
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Check user's balance
    const [userRows] = await connection.query('SELECT balance FROM users WHERE userId = ?', [userId]);
    const user = userRows[0];

    if (!user || user.balance < total) {
      await connection.rollback();
      return res.status(400).json({ message: 'Insufficient balance.' });
    }

    // 2. Update product stock for each item in the cart
    for (const item of cart) {
      const [productRows] = await connection.query('SELECT qunty FROM product WHERE proId = ? FOR UPDATE', [item.proId]);
      const product = productRows[0];

      if (!product || product.qunty < item.qunty) {
        await connection.rollback();
        return res.status(400).json({ message: `Not enough stock for ${item.proName}.` });
      }

      const newQuantity = product.qunty - item.qunty;
      await connection.query('UPDATE product SET qunty = ? WHERE proId = ?', [newQuantity, item.proId]);
    }

    // 3. Update user's balance
    const newBalance = user.balance - total;
    await connection.query('UPDATE users SET balance = ? WHERE userId = ?', [newBalance, userId]);

    await connection.commit();

    res.status(200).json({ message: 'Purchase successful!', newBalance });

  } catch (error) {
    await connection.rollback();
    console.error('Purchase failed:', error);
    res.status(500).json({ message: 'Failed to complete purchase.' });
  } finally {
    connection.release();
  }
};
