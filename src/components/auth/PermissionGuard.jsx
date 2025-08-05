import React from 'react';
import { useAuth } from './AuthProvider';

// Helper function để kiểm tra quyền theo module và action
export function hasPermission(permissions, module, action) {
  if (!permissions || !permissions[module]) {
    return false;
  }
  return permissions[module][action] === true;
}

// Component bảo vệ route dựa trên quyền hạn
export function PermissionGuard({ children, module, action, fallback = null }) {
  const { permissions, isLoading } = useAuth();

  if (isLoading) {
    return null; // or a loading spinner
  }

  if (!hasPermission(permissions, module, action)) {
    return fallback === undefined ? (
      <div className="text-center p-8">
        <p className="text-slate-500">Bạn không có quyền truy cập chức năng này.</p>
      </div>
    ) : fallback;
  }

  return children;
}