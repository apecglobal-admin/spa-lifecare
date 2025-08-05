import React, { useState, useEffect } from 'react';
import { useBranch } from './BranchContext';
import { useAuth } from '../auth/AuthProvider';
import { hasPermission } from '../auth/PermissionGuard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Building, MapPin, Phone, Settings, X, Shield } from 'lucide-react';

export default function BranchSelectorModal() {
  const {
    branches,
    selectBranch,
    isLoading,
    isChangeBranchModalOpen,
    closeChangeBranchModal,
    openBranchManagement,
    selectedBranch: currentGlobalBranch
  } = useBranch();

  const { lifeCareUser, permissions } = useAuth();
  const [localSelectedBranch, setLocalSelectedBranch] = useState(currentGlobalBranch);
  
  useEffect(() => {
    setLocalSelectedBranch(currentGlobalBranch);
  }, [currentGlobalBranch]);

  const handleConfirm = () => {
    if (localSelectedBranch) {
      selectBranch(localSelectedBranch);
    }
    closeChangeBranchModal();
  };
  
  const handleManageBranches = () => {
    closeChangeBranchModal();
    openBranchManagement();
  };

  const isBranchAdmin = lifeCareUser?.isSuperAdmin || hasPermission(permissions, 'branches', 'view');

  const availableBranches = isBranchAdmin ? branches : branches.filter(b => b.id === lifeCareUser?.branch_id);

  if (!isChangeBranchModalOpen) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <Card className="w-full max-w-md bg-white">
          <CardContent className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
            <p className="text-slate-600">Đang tải danh sách chi nhánh...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-2xl bg-white">
        <CardHeader className="text-center border-b flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Building className="w-6 h-6 text-emerald-600" />
            Chọn Chi nhánh làm việc
            {isBranchAdmin && (
              <div className="flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded-md text-xs">
                <Shield className="w-3 h-3" />
                Admin
              </div>
            )}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={closeChangeBranchModal}>
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>
        <CardContent className="p-6">
          {!availableBranches || availableBranches.length === 0 ? (
            <div className="text-center py-8">
              <Building className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 mb-4">
                {isBranchAdmin 
                  ? "Chưa có chi nhánh nào được tạo" 
                  : "Bạn chưa được phân công vào chi nhánh nào"
                }
              </p>
              <p className="text-sm text-slate-400 mb-6">
                {isBranchAdmin 
                  ? "Vui lòng tạo chi nhánh đầu tiên để bắt đầu sử dụng hệ thống"
                  : "Vui lòng liên hệ quản trị viên để được phân công chi nhánh"
                }
              </p>
              {isBranchAdmin && (
                <Button 
                  onClick={handleManageBranches}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Quản lý Chi nhánh
                </Button>
              )}
            </div>
          ) : (
            <>
              {isBranchAdmin && availableBranches.length > 1 && (
                <div className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="flex items-center gap-2 text-purple-800 text-sm">
                    <Shield className="w-4 h-4" />
                    <span className="font-medium">Quyền Admin:</span>
                    <span>Bạn có thể truy cập tất cả {availableBranches.length} chi nhánh trong hệ thống</span>
                  </div>
                </div>
              )}
              
              <div className="grid gap-3 mb-6 max-h-96 overflow-y-auto">
                {availableBranches.map((branch) => (
                  <div
                    key={branch.id}
                    onClick={() => setLocalSelectedBranch(branch)}
                    className={`p-4 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md ${
                      localSelectedBranch?.id === branch.id
                        ? 'border-emerald-500 bg-emerald-50'
                        : 'border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${
                        localSelectedBranch?.id === branch.id 
                          ? 'bg-emerald-500' 
                          : 'bg-slate-100'
                      }`}>
                        <Building className={`w-5 h-5 ${
                          localSelectedBranch?.id === branch.id 
                            ? 'text-white' 
                            : 'text-slate-600'
                        }`} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900 mb-1">
                          {branch.name}
                        </h3>
                        {branch.address && (
                          <div className="flex items-center gap-1 text-sm text-slate-600 mb-1">
                            <MapPin className="w-3 h-3" />
                            <span>{branch.address}</span>
                          </div>
                        )}
                        {branch.phone && (
                          <div className="flex items-center gap-1 text-sm text-slate-600">
                            <Phone className="w-3 h-3" />
                            <span>{branch.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex justify-between items-center">
                {isBranchAdmin && hasPermission(permissions, 'branches', 'create') && (
                  <Button
                    variant="outline"
                    onClick={handleManageBranches}
                    className="flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" />
                    Quản lý Chi nhánh
                  </Button>
                )}
                <div className="flex-grow"></div>
                <Button
                  onClick={handleConfirm}
                  disabled={!localSelectedBranch}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 ml-auto"
                >
                  Xác nhận chọn chi nhánh
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}