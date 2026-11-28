import { apiRequest } from './api';
import { getStaffSession } from './authSession';

// Get the logged-in administrator's token
function getAuthHeaders() {
  const session = getStaffSession();

  if (!session?.access_token) {
    throw new Error('Please log in first.');
  }

  return {
    Authorization: `Bearer ${session.access_token}`,
  };
}

// Retrieve restaurant settings
export async function fetchRestaurantSettings() {
  const response = await apiRequest(
    '/admin/settings/restaurant',
    {
      method: 'GET',
      headers: getAuthHeaders(),
    }
  );

  return response.data;
}

// Update restaurant settings
export async function saveRestaurantSettings(settings) {
  const response = await apiRequest(
    '/admin/settings/restaurant',
    {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: settings,
    }
  );

  return response.data;
}