import { adminSupabase } from '../config/supabase.js';

// Admin authentication and role authorization are applied by routes/admin.js.
export async function getSalesReport(req, res) {
  const restaurantId = Number(req.user?.restaurant_id);
  const after = Number(req.query.after ?? 0);
  if (!Number.isSafeInteger(restaurantId) || restaurantId <= 0) {
    return res.status(403).json({ success: false, message: 'Invalid Admin restaurant assignment.' });
  }
  if (!Number.isSafeInteger(after) || after < 0) {
    return res.status(400).json({ success: false, message: 'Invalid sales cursor.' });
  }
  try {
    const { data, error } = await adminSupabase.from('customer_order')
      .select('order_id,order_number,table_id,total_amount,payment_method,payment_status,paid_at,restaurant_table(table_number),order_item(item_id,item_name,quantity,unit_price,menu_item(image_url))')
      .eq('restaurant_id', restaurantId)
      .eq('payment_status', 'PAID')
      .neq('status', 'CANCELLED')
      .not('paid_at', 'is', null)
      .gt('order_id', after)
      .order('order_id', { ascending: true })
      .limit(100);
    if (error) throw error;
    const orders = data ?? [];
    return res.json({ success: true, data: orders,
      nextCursor: orders.length === 100 ? orders.at(-1).order_id : null });
  } catch (error) {
    console.error('Sales report query failed:', error);
    const missingPayment = ['42703', 'PGRST204'].includes(error.code);
    return res.status(missingPayment ? 503 : 500).json({ success: false,
      message: missingPayment ? 'Payment setup is missing. Run database/payment-setup.sql first.' : 'Could not retrieve sales records.' });
  }
}

// Payment records are separate from kitchen preparation status.
const paymentFields = 'order_id,order_number,table_id,status,ordered_at,total_amount,payment_method,payment_status,paid_at,card_brand,card_last4';

export async function getPaymentRecords(req, res) {
  const restaurantId = Number(req.user?.restaurant_id);
  const after = Number(req.query.after ?? 0);
  if (!Number.isSafeInteger(restaurantId) || restaurantId <= 0) {
    return res.status(403).json({ success: false, message: 'Invalid Admin restaurant assignment.' });
  }
  if (!Number.isSafeInteger(after) || after < 0) {
    return res.status(400).json({ success: false, message: 'Invalid payment cursor.' });
  }
  try {
    const { data, error } = await adminSupabase.from('customer_order')
      .select(paymentFields)
      .eq('restaurant_id', restaurantId)
      .gt('order_id', after)
      .order('order_id', { ascending: true })
      .limit(100);
    if (error) throw error;
    const orders = data ?? [];
    return res.json({ success: true, data: orders,
      nextCursor: orders.length === 100 ? orders.at(-1).order_id : null });
  } catch (error) {
    console.error('Payment records query failed:', error);
    const missing = ['42703', 'PGRST204'].includes(error.code);
    return res.status(missing ? 503 : 500).json({ success: false,
      message: missing ? 'Payment setup is missing. Check database/payment-setup.sql.' : 'Could not retrieve payment records.' });
  }
}

export async function confirmCounterPayment(req, res) {
  const restaurantId = Number(req.user?.restaurant_id);
  const orderId = Number(req.params.id);
  if (!Number.isSafeInteger(restaurantId) || restaurantId <= 0) {
    return res.status(403).json({ success: false, message: 'Invalid Admin restaurant assignment.' });
  }
  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid order ID.' });
  }
  try {
    // Atomic conditional update: no duplicate confirmation, no card or cancelled orders.
    const { data, error } = await adminSupabase.from('customer_order')
      .update({ payment_status: 'PAID', paid_at: new Date().toISOString() })
      .eq('restaurant_id', restaurantId)
      .eq('order_id', orderId)
      .eq('payment_method', 'COUNTER')
      .eq('payment_status', 'UNPAID')
      .neq('status', 'CANCELLED')
      .select(paymentFields)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ success: false,
      message: 'This order is no longer eligible for payment confirmation. Close and refresh the list.' });
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Counter payment confirmation failed:', error);
    return res.status(500).json({ success: false, message: 'Could not confirm payment. Refresh before retrying.' });
  }
}
