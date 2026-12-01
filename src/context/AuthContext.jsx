import React, { createContext, useContext, useState, useEffect } from 'react';
import { portalService } from '../services/portalService';
import { INITIAL_USERS } from '../services/mockData';
import {
  ROLES,
  ROLE_LABELS,
  PERMISSIONS,
  hasPermission,
  getAssignedGamesForUser,
} from '../config/permissions';

export { ROLES, ROLE_LABELS, PERMISSIONS };

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    portalService.init();
    const currentUser = portalService.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  }, []);

  const login = (email, password) => {
    const found = portalService.loginUser(email, password);
    setUser(found);
    return found;
  };

  const register = (userData) => {
    // Self-registration creates a pending account awaiting admin approval
    return portalService.registerUser(userData);
  };

  const logout = () => {
    portalService.setCurrentUser(null);
    setUser(null);
  };

  // Quick switch for reviewers & evaluators to test all RBAC levels
  const switchRole = (targetRole) => {
    const users = portalService.getUsers();
    let targetUser = users.find(
      (u) => u.role === targetRole && (u.accountStatus || 'approved') === 'approved'
    );
    if (!targetUser) {
      targetUser = INITIAL_USERS.find((u) => u.role === targetRole);
    }
    if (targetUser) {
      portalService.setCurrentUser(targetUser);
      setUser({ ...targetUser });
    }
  };

  const refreshUser = () => {
    if (user) {
      const refreshed = portalService.getUserById(user.id);
      if (refreshed && (refreshed.accountStatus || 'approved') === 'approved') {
        setUser({ ...refreshed });
      } else {
        portalService.setCurrentUser(null);
        setUser(null);
      }
    }
  };

  const hasRole = (role) => {
    if (!user) return false;
    return user.role === role;
  };

  const hasAnyRole = (roles = []) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  const can = (permission) => hasPermission(user, permission);

  const assignedGames = getAssignedGamesForUser(user);

  const value = {
    user,
    role: user?.role || null,
    isAuthenticated: !!user,
    loading,
    login,
    register,
    logout,
    switchRole,
    refreshUser,
    hasRole,
    hasAnyRole,
    can,
    assignedGames,
    ROLES,
    ROLE_LABELS,
    PERMISSIONS,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
