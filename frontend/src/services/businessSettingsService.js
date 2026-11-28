import { apiRequest } from './api';
import { getStaffSession } from './authSession';


// Shared authenticated API request
async function request(path, method = 'GET', body) {

  const token = getStaffSession()?.access_token;

  // Check whether the user is logged in
  if (!token) {
    throw new Error('Please sign in.');
  }

  // Send request to the backend
  return (
    await apiRequest('/admin/settings/' + path, {
      method,
      body,
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
  ).data;
}


// ==========================================
// BUSINESS SETTINGS
// ==========================================

// Retrieve business settings
export const getBusinessSettings = () =>
  request('business');


// Update business settings
export const updateBusinessSettings = body =>
  request('business', 'PATCH', body);


// ==========================================
// STAFF MANAGEMENT
// ==========================================

// Retrieve all staff accounts
export const listStaff = () =>
  request('staff');


// Create a new staff account
export const createStaff = body =>
  request('staff', 'POST', body);


// Update an existing staff account
export const updateStaff = (id, body) =>
  request(
    'staff/' + encodeURIComponent(id),
    'PATCH',
    body
  );