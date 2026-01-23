// src/utils/backendApiClient.js
/**
 * Backend API Client - Drop-in replacement for AppSheet API calls
 * Maintains compatibility with existing frontend code
 */

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api";

class BackendApiClient {
  /**
   * Generic API request - mimics AppSheet API structure
   * This is the main method used by authUtils.apiRequest()
   */
  async apiRequest(tableName, action, data, select = {}) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/tables/${tableName}/Action`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            // Pass user ID if needed
            ...(data.userId && { "x-user-id": data.userId }),
          },
          body: JSON.stringify({
            Action: action,
            Properties: { select },
            ...data,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      // AppSheet returns data directly as array, our API wraps in { data }
      if (result.success && result.data) {
        return result.data;
      }

      return result;
    } catch (error) {
      console.error("Backend API request failed:", error);
      throw error;
    }
  }

  /**
   * RESTful GET all records
   */
  async getRecords(tableName) {
    const response = await fetch(`${API_BASE_URL}/tables/${tableName}`);
    const result = await response.json();
    console.log("result", result);
    return response.status === 200 ? result : [];
  }

  /**
   * RESTful GET single record
   */
  async getRecord(tableName, id) {
    const response = await fetch(`${API_BASE_URL}/tables/${tableName}/${id}`);
    const result = await response.json();
    return response.status === 200 ? result : [];

  }

  /**
   * RESTful POST - create record
   */
  async createRecord(tableName, data) {
    const response = await fetch(`${API_BASE_URL}/tables/${tableName}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    return response.status === 200 ? result : [];

  }

  /**
   * RESTful PUT - update record
   */
  async updateRecord(tableName, id, data) {
    const response = await fetch(`${API_BASE_URL}/tables/${tableName}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    return response.status === 200 ? result : [];
  }

  /**
   * RESTful DELETE - delete record
   */
  async deleteRecord(tableName, id) {
    const response = await fetch(`${API_BASE_URL}/tables/${tableName}/${id}`, {
      method: "DELETE",
    });
    const result = await response.json();
    return response.status === 200 ? result : [];
  }

  /**
   * Login
   */
  async login(username, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const result = await response.json();
    return response.status === 200 ? result : [];
  }
}

export default new BackendApiClient();
