import { apiRequest } from './api';

export async function fetchPublicRestaurantInfo(
  restaurantId = 1
) {
  const response = await apiRequest(
    `/menu/restaurant/${restaurantId}`,
    {
      method: 'GET',
    }
  );

  return response.data;
}