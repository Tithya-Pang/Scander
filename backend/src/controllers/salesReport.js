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
