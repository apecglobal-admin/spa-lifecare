import React from 'react';
import { useBranch } from './BranchContext';
import BranchSelectorModal from './BranchSelectorModal';
import BranchManagement from '../settings/BranchManagement';

export default function BranchGate({ children }) {
  const { 
    branches, 
    selectedBranch, 
    isLoading, 
    showBranchManagement,
    selectBranch, 
    openBranchManagement,
    closeBranchManagement,
    reloadBranches
  } = useBranch();

  // Show branch management modal
  if (showBranchManagement) {
    return (
      <BranchManagement 
        onClose={closeBranchManagement}
        onBranchCreated={reloadBranches}
      />
    );
  }

  // Show branch selector if no branch is selected
  if (!selectedBranch) {
    return (
      <BranchSelectorModal
        branches={branches}
        onSelectBranch={selectBranch}
        onManageBranches={openBranchManagement}
        isLoading={isLoading}
      />
    );
  }

  // Render children if branch is selected
  return children;
}