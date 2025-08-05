import React, { useState, useEffect } from 'react';
import { useBranch } from '../branch/BranchContext';
import { Branch } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Plus, Save, Trash2, Edit, Building } from 'lucide-react';
import { useAlert } from '../shared/AlertContext';
import { PermissionGuard } from '../auth/PermissionGuard';
import { Skeleton } from '@/components/ui/skeleton';

export default function BranchManagement() {
  const { showBranchManagement, closeBranchManagement, reloadBranches } = useBranch();
  const { showAlert } = useAlert();
  
  const [branches, setBranches] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [formData, setFormData] = useState({ name: '', address: '', phone: '' });

  useEffect(() => {
    if (showBranchManagement) {
      loadBranchesData();
    }
  }, [showBranchManagement]);

  const loadBranchesData = async () => {
    setIsLoading(true);
    try {
      const branchList = await Branch.list();
      setBranches(branchList);
    } catch (error) {
      console.error("Lỗi tải danh sách chi nhánh:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (branch) => {
    setEditingBranch(branch);
    setFormData({ name: branch.name, address: branch.address || '', phone: branch.phone || '' });
  };
  
  const handleAddNew = () => {
    setEditingBranch({ id: null }); // A placeholder to indicate "new" mode
    setFormData({ name: '', address: '', phone: '' });
  };

  const handleCancel = () => {
    setEditingBranch(null);
    setFormData({ name: '', address: '', phone: '' });
  };

  const handleSave = async () => {
    if (!formData.name) {
      showAlert({ title: "Lỗi", message: "Tên chi nhánh là bắt buộc.", type: "error" });
      return;
    }
    
    try {
      if (editingBranch?.id) { // Editing existing branch
        await Branch.update(editingBranch.id, formData);
        showAlert({ title: "Thành công", message: "Cập nhật chi nhánh thành công!", type: "success" });
      } else { // Creating new branch
        await Branch.create(formData);
        showAlert({ title: "Thành công", message: "Tạo mới chi nhánh thành công!", type: "success" });
      }
      
      handleCancel();
      const updatedBranches = await reloadBranches(); // reload from context
      setBranches(updatedBranches);
    } catch (error) {
      console.error("Lỗi lưu chi nhánh:", error);
      showAlert({ title: "Lỗi", message: "Đã có lỗi xảy ra khi lưu chi nhánh.", type: "error" });
    }
  };

  const handleDelete = async (branchId) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa chi nhánh này? Hành động này không thể hoàn tác.')) {
      try {
        await Branch.delete(branchId);
        showAlert({ title: "Thành công", message: "Đã xóa chi nhánh.", type: "success" });
        const updatedBranches = await reloadBranches();
        setBranches(updatedBranches);
      } catch (error) {
        console.error("Lỗi xóa chi nhánh:", error);
        showAlert({ title: "Lỗi", message: "Không thể xóa chi nhánh. Có thể chi nhánh đang được sử dụng.", type: "error" });
      }
    }
  };

  if (!showBranchManagement) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <Card className="bg-white p-0 rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <CardHeader className="flex flex-row justify-between items-center border-b p-4">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Building className="w-6 h-6 text-emerald-600"/>
            Quản lý Chi nhánh
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={closeBranchManagement}>
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>
        
        <CardContent className="p-6 flex-grow overflow-y-auto">
          {isLoading ? (
             <div className="space-y-4">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <div className="space-y-4">
              {branches.map(branch => (
                <div key={branch.id} className="p-4 border rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                  <div className='flex-grow'>
                    <h3 className="font-semibold text-slate-800">{branch.name}</h3>
                    {branch.address && <p className="text-sm text-slate-500">{branch.address}</p>}
                    {branch.phone && <p className="text-sm text-slate-500">{branch.phone}</p>}
                  </div>
                  <div className="flex gap-2 self-end sm:self-center">
                    <PermissionGuard module="branches" action="update">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(branch)}>
                        <Edit className="w-4 h-4 mr-1"/> Sửa
                      </Button>
                    </PermissionGuard>
                    <PermissionGuard module="branches" action="delete">
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(branch.id)}>
                        <Trash2 className="w-4 h-4 mr-1"/> Xóa
                      </Button>
                    </PermissionGuard>
                  </div>
                </div>
              ))}
              
              {!editingBranch && (
                <PermissionGuard module="branches" action="create">
                  <Button onClick={handleAddNew} className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="w-4 h-4 mr-2"/> Thêm chi nhánh mới
                  </Button>
                </PermissionGuard>
              )}

              {editingBranch && (
                 <PermissionGuard module="branches" action={editingBranch.id ? "update" : "create"}>
                    <div className="p-4 border-2 border-emerald-500 rounded-lg mt-6 space-y-4">
                      <h3 className="font-semibold text-lg">{editingBranch.id ? 'Sửa chi nhánh' : 'Thêm chi nhánh mới'}</h3>
                      <div className="space-y-2">
                        <label htmlFor="name" className="text-sm font-medium">Tên chi nhánh*</label>
                        <Input id="name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Tên chi nhánh"/>
                      </div>
                       <div className="space-y-2">
                        <label htmlFor="address" className="text-sm font-medium">Địa chỉ</label>
                        <Input id="address" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Địa chỉ"/>
                      </div>
                       <div className="space-y-2">
                        <label htmlFor="phone" className="text-sm font-medium">Số điện thoại</label>
                        <Input id="phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="Số điện thoại"/>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={handleCancel}>Hủy</Button>
                        <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700"><Save className="w-4 h-4 mr-2"/> Lưu</Button>
                      </div>
                    </div>
                </PermissionGuard>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}