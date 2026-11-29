import { apiRequest } from './api';
import { getStaffSession } from './authSession';

export async function getSalesRecords(signal) {
  const token = getStaffSession()?.access_token;
  if (!token) throw new Error('Your staff session has expired. Please sign in again.');
  const records = [];
  let after = 0;
  do {
    const response = await apiRequest(`/admin/reports/sales?after=${after}`, {
      headers: { Authorization: `Bearer ${token}` }, signal, cache: 'no-store'
    });
    if (!Array.isArray(response?.data)) throw new Error('Invalid sales report response.');
    records.push(...response.data);
    if (response.nextCursor == null) break;
    const next = Number(response.nextCursor);
    if (!Number.isSafeInteger(next) || next <= after) throw new Error('Invalid sales report pagination.');
    after = next;
  } while (true);
  return records;
}
