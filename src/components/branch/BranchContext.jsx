import React, { createContext, useState, useEffect, useContext } from 'react';
import { Branch } from '@/api/entities';
import { useAuth } from '../auth/AuthProvider';
import { hasPermission } from '../auth/PermissionGuard';

const BranchContext = createContext(null);

export const BranchProvider = ({ children }) => {
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showBranchManagement, setShowBranchManagement] = useState(false);
  const [isChangeBranchModalOpen, setIsChangeBranchModalOpen] = useState(false);
  const { lifeCareUser, permissions, isLoading: isAuthLoading } = useAuth();

  useEffect(() => {
    if (isAuthLoading) return; // Chờ cho AuthProvider load xong

    const init = async () => {
      setIsLoading(true);
      try {
        const branchList = await Branch.list();
        setBranches(branchList);

        const isBranchAdmin = lifeCareUser?.isSuperAdmin || hasPermission(permissions, 'branches', 'view');
        
        let initialBranch = null;
        const savedBranchId = localStorage.getItem('selectedBranchId');
        
        if (savedBranchId) {
            initialBranch = branchList.find(b => b.id === savedBranchId);
        }

        if (isBranchAdmin) {
          // Admin có thể ở lại chi nhánh đã lưu, hoặc mặc định là chi nhánh đầu tiên
          if (!initialBranch && branchList.length > 0) {
            initialBranch = branchList[0];
          }
        } else {
          // Người dùng thường chỉ có thể ở chi nhánh được gán của họ
          if (lifeCareUser?.branch_id) {
              const assignedBranch = branchList.find(b => b.id === lifeCareUser.branch_id);
              // Nếu chi nhánh đã lưu khác với chi nhánh được gán, ưu tiên gán
              if (initialBranch?.id !== assignedBranch?.id) {
                  initialBranch = assignedBranch;
              } else if (!initialBranch) {
                  initialBranch = assignedBranch;
              }
          } else {
            initialBranch = null; // Không được gán chi nhánh
          }
        }

        selectBranch(initialBranch);
      } catch (error) {
        console.error("Lỗi khởi tạo chi nhánh:", error);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [isAuthLoading, lifeCareUser, permissions]);

  const selectBranch = (branch) => {
    if (branch) {
      setSelectedBranch(branch);
      localStorage.setItem('selectedBranchId', branch.id);
    } else {
      setSelectedBranch(null);
      localStorage.removeItem('selectedBranchId');
    }
  };

  const reloadBranches = async () => {
    try {
      const branchList = await Branch.list();
      setBranches(branchList);
      return branchList;
    } catch(e) {
      console.error(e);
      return [];
    }
  };

  const openBranchManagement = () => setShowBranchManagement(true);
  const closeBranchManagement = () => setShowBranchManagement(false);
  const openChangeBranchModal = () => setIsChangeBranchModalOpen(true);
  const closeChangeBranchModal = () => setIsChangeBranchModalOpen(false);

  const value = {
    branches,
    selectedBranch,
    isLoading,
    showBranchManagement,
    isChangeBranchModalOpen,
    selectBranch,
    reloadBranches,
    openBranchManagement,
    closeBranchManagement,
    openChangeBranchModal,
    closeChangeBranchModal
  };

  return (
    <BranchContext.Provider value={value}>
      {children}
    </BranchContext.Provider>
  );
};

export const useBranch = () => {
  const context = useContext(BranchContext);
  if (!context) {
    throw new Error('useBranch must be used within a BranchProvider');
  }
  return context;
};