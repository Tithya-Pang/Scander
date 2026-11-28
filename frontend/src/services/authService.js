
import { apiRequest } from './api';
import {
  getStaffSession,
  saveStaffSession, clearStaffSession
} from './authSession';

// Send login credentials to Express backend.
export async function loginStaff(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: {
      email,
      password,
    },
  });
}

// Get authentication headers
function getAuthHeaders() {
  const session = getStaffSession();

  if (!session?.access_token) {
    throw new Error('Please log in first.');
  }

  return {
    Authorization: `Bearer ${session.access_token}`
  };
}

// Retrieve staff profile
export async function fetchStaffProfile() {
  const response = await apiRequest('/auth/me', {
    method: 'GET',
    headers: getAuthHeaders()
  });

  return response.user;
}

// Update staff profile
export async function saveStaffProfile(fullName) {
  const originalToken = getStaffSession()?.access_token;
  const response = await apiRequest('/auth/me', {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: {
      full_name: fullName
    }
  });

  const session = getStaffSession();

  if (session?.access_token && session.access_token === originalToken) {
    saveStaffSession(session.access_token, {
      ...session.user,
      ...response.user
    });
  }

  return response.user;
}

export async function changeStaffPassword(currentPassword, newPassword) {
  return apiRequest('/auth/password', {method:'PATCH',headers:getAuthHeaders(),body:{current_password:currentPassword,new_password:newPassword}});
}
export async function logoutStaff() {
  const headers = getStaffSession()?.access_token ? getAuthHeaders() : null;
  clearStaffSession();
  if (headers) await apiRequest('/auth/logout',{method:'POST',headers,signal:AbortSignal.timeout(5000)});
}
