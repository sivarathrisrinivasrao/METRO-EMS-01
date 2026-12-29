import apiService from "../services/apiService";

const ALLOWED_ROLES = ["admin", "admin-ems"];

// Roles allowed to download logs
const DOWNLOAD_LOG_ROLES = ["admin", "admin-ems"];

// Get user
export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("userData") || "{}");
  } catch {
    return {};
  }
};

// Get role
export const getUserRole = () => {
  return getUser()?.role?.toLowerCase() || "";
};

// General access
export const hasAccess = () => {
  return ALLOWED_ROLES.includes(getUserRole());
};

// Download logs permission
export const canDownloadLogs = () => {
  return DOWNLOAD_LOG_ROLES.includes(getUserRole());
};

// Logout
export const logout = () => {
  localStorage.removeItem("userData");
  localStorage.removeItem("authToken");
};


export const handleAuditLog = async (page, action) => {
  try {
    const userData = JSON.parse(
      localStorage.getItem("userData") || "{}"
    );

    await apiService.auditLog({
      username: userData.username,
      page,
      action,
    });

  } catch (err) {
    console.error("Audit log failed:", err);
  }
};
