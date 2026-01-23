/**
 * Map utility functions for customer map features
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {Object} point1 - { lat, lng }
 * @param {Object} point2 - { lat, lng }
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (point1, point2) => {
  const R = 6371; // Earth radius in km
  const dLat = toRad(point2.lat - point1.lat);
  const dLng = toRad(point2.lng - point1.lng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.lat)) *
      Math.cos(toRad(point2.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const toRad = (value) => (value * Math.PI) / 180;

/**
 * Format currency in VND
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount || 0);
};

/**
 * Get unique values from array of objects by key
 * @param {Array} array - Array of objects
 * @param {string} key - Key to extract unique values from
 * @returns {Array} Array of unique values
 */
export const getUniqueValues = (array, key) => {
  return [...new Set(array.map((item) => item[key]).filter(Boolean))];
};

/**
 * Debounce function
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function
 */
export const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

/**
 * Check if coordinates are valid
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {boolean} True if valid
 */
export const isValidCoordinate = (lat, lng) => {
  return (
    lat !== null &&
    lng !== null &&
    lat !== undefined &&
    lng !== undefined &&
    lat !== '' &&
    lng !== '' &&
    !isNaN(parseFloat(lat)) &&
    !isNaN(parseFloat(lng)) &&
    parseFloat(lat) >= -90 &&
    parseFloat(lat) <= 90 &&
    parseFloat(lng) >= -180 &&
    parseFloat(lng) <= 180
  );
};

/**
 * Get map center from customers list
 * @param {Array} customers - Array of customer objects with LAT and LONG
 * @returns {Object} { lat, lng } center point
 */
export const getMapCenter = (customers) => {
  const validCustomers = customers.filter((c) =>
    isValidCoordinate(c.LAT, c.LONG)
  );

  if (validCustomers.length === 0) {
    return { lat: 10.8231, lng: 106.6297 }; // Default: Ho Chi Minh City
  }

  const avgLat =
    validCustomers.reduce((sum, c) => sum + parseFloat(c.LAT), 0) /
    validCustomers.length;
  const avgLng =
    validCustomers.reduce((sum, c) => sum + parseFloat(c.LONG), 0) /
    validCustomers.length;

  return { lat: avgLat, lng: avgLng };
};

/**
 * Calculate heatmap weight based on customer value
 * @param {Object} customer - Customer object
 * @returns {number} Weight value (1-6)
 */
export const calculateHeatWeight = (customer) => {
  let weight = 1;

  // Higher weight for actual customers
  if (customer['CHỐT THÀNH KH'] === 'KH') {
    weight *= 2;
  }

  // Weight by rating (1-5 stars)
  const rating = (customer['ĐÁNH GIÁ TIỂM NĂNG'] || '').length;
  if (rating > 0) {
    weight *= rating / 5 || 0.5;
  }

  // Weight by revenue
  const revenue = parseFloat(customer['SỐ TIỀN']) || 0;
  if (revenue > 1000000000) weight *= 3; // >1 billion VND
  else if (revenue > 500000000) weight *= 2;
  else if (revenue > 100000000) weight *= 1.5;

  return Math.min(weight, 6); // Cap at 6
};

/**
 * Format distance for display
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string} Formatted distance string
 */
export const formatDistance = (distanceKm) => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  }
  return `${distanceKm.toFixed(1)}km`;
};

/**
 * Get directions URL for Google Maps
 * @param {Object} origin - { lat, lng } starting point
 * @param {Object} destination - { lat, lng } destination point
 * @param {string} travelMode - 'driving' | 'walking' | 'bicycling' | 'transit'
 * @returns {string} Google Maps URL
 */
export const getDirectionsUrl = (origin, destination, travelMode = 'driving') => {
  return `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=${travelMode}`;
};

/**
 * Parse number safely
 * @param {*} value - Value to parse
 * @returns {number} Parsed number or 0
 */
export const parseNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  const cleaned = String(value).replace(/[^\d.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

/**
 * Group array by key
 * @param {Array} array - Array to group
 * @param {string} key - Key to group by
 * @returns {Object} Grouped object
 */
export const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const groupKey = item[key] || 'Khác';
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
};

/**
 * Count occurrences in array
 * @param {Array} array - Array to count
 * @param {string} key - Key to count by
 * @returns {Object} Count object
 */
export const countBy = (array, key) => {
  return array.reduce((result, item) => {
    const countKey = item[key] || 'Khác';
    result[countKey] = (result[countKey] || 0) + 1;
    return result;
  }, {});
};
