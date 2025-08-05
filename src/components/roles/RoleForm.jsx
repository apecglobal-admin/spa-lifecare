
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { X, Save } from 'lucide-react';
import { useAlert } from '../shared/AlertContext';

// Định nghĩa các module và quyền hạn
const permissionModules = [
  {
    key: 'dashboard',
    label: 'Bảng điều khiển',
    permissions: [
      { key: 'view', label: 'Xem dashboard' }
    ]
  },
  {
    key: 'customers',
    label: 'Khách hàng',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Thêm mới' },
      { key: 'update', label: 'Chỉnh sửa' },
      { key: 'delete', label: 'Xóa' }
    ]
  },
  {
    key: 'appointments',
    label: 'Lịch hẹn',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Đặt lịch mới' },
      { key: 'update', label: 'Chỉnh sửa lịch' },
      { key: 'delete', label: 'Hủy lịch' },
      { key: 'checkin', label: 'Check-in & Check-out' }, // Changed this line
      { key: 'change_status', label: 'Thay đổi trạng thái' }
    ]
  },
  {
    key: 'customer_packages',
    label: 'Gói đã mua',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Bán gói mới' },
      { key: 'update', label: 'Chỉnh sửa gói' },
      { key: 'delete', label: 'Xóa gói' },
      { key: 'use_service', label: 'Sử dụng dịch vụ' }
    ]
  },
  {
    key: 'services',
    label: 'Dịch vụ & Gói',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Thêm mới' },
      { key: 'update', label: 'Chỉnh sửa' },
      { key: 'delete', label: 'Xóa' }
    ]
  },
  {
    key: 'employees',
    label: 'Hồ sơ Nhân viên',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Thêm nhân viên' },
      { key: 'update', label: 'Chỉnh sửa hồ sơ' },
      { key: 'delete', label: 'Xóa nhân viên' }
    ]
  },
  {
    key: 'users',
    label: 'Tài khoản Người dùng',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Tạo tài khoản' },
      { key: 'update', label: 'Chỉnh sửa tài khoản' },
      { key: 'delete', label: 'Xóa tài khoản' }
    ]
  },
  {
    key: 'roles',
    label: 'Vai trò & Phân quyền',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Tạo vai trò' },
      { key: 'update', label: 'Chỉnh sửa vai trò' },
      { key: 'delete', label: 'Xóa vai trò' }
    ]
  },
  {
    key: 'rooms',
    label: 'Phòng',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Thêm phòng' },
      { key: 'update', label: 'Chỉnh sửa phòng' },
      { key: 'delete', label: 'Xóa phòng' },
      { key: 'change_status', label: 'Thay đổi trạng thái' }
    ]
  },
  {
    key: 'financial',
    label: 'Tài chính',
    permissions: [
      { key: 'view', label: 'Xem giao dịch' },
      { key: 'create', label: 'Thêm giao dịch' },
      { key: 'update', label: 'Chỉnh sửa' },
      { key: 'delete', label: 'Xóa giao dịch' }
    ]
  },
  {
    key: 'reports',
    label: 'Báo cáo',
    permissions: [
      { key: 'view', label: 'Xem báo cáo' },
      { key: 'export', label: 'Xuất báo cáo' }
    ]
  },
  {
    key: 'settings',
    label: 'Cài đặt',
    permissions: [
      { key: 'view', label: 'Xem cài đặt' },
      { key: 'update', label: 'Thay đổi cài đặt' }
    ]
  },
  {
    key: 'branches',
    label: 'Chi nhánh (Admin)',
    permissions: [
      { key: 'view', label: 'Xem danh sách' },
      { key: 'create', label: 'Thêm chi nhánh' },
      { key: 'update', label: 'Chỉnh sửa chi nhánh' },
      { key: 'delete', label: 'Xóa chi nhánh' }
    ]
  }
];

export default function RoleForm({ role, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissions: {},
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (role) {
      setFormData({
        name: role.name,
        description: role.description || '',
        permissions: role.permissions || {},
      });
    } else {
      setFormData({
        name: '',
        description: '',
        permissions: {},
      });
    }
  }, [role]);

  const handlePermissionChange = (module, action, checked) => {
    setFormData((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [module]: {
          ...prev.permissions[module],
          [action]: checked,
        },
      },
    }));
  };

  const handleSelectAllModule = (module, checked) => {
    const modulePermissions = {};
    permissionModules.find(m => m.key === module)?.permissions.forEach(p => {
      modulePermissions[p.key] = checked;
    });
    
    setFormData((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [module]: modulePermissions,
      },
    }));
  };

  const isModuleFullySelected = (module) => {
    const moduleConfig = permissionModules.find(m => m.key === module);
    if (!moduleConfig) return false;
    
    return moduleConfig.permissions.every(p => 
      formData.permissions[module] && formData.permissions[module][p.key]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSave(formData);
    } catch (error) {
      console.error("Lỗi lưu vai trò:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">{role ? 'Chỉnh sửa Vai trò' : 'Tạo Vai trò mới'}</h2>
            <Button variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Tên vai trò *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ví dụ: Lễ tân, Kỹ thuật viên..."
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Mô tả</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Mô tả chi tiết về vai trò này..."
              />
            </div>
          </div>
          
          <div className="space-y-4">
            <Label className="text-base font-semibold">Phân quyền chi tiết</Label>
            <div className="space-y-6">
              {permissionModules.map((module) => (
                <div key={module.key} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-slate-900">{module.label}</h3>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`select-all-${module.key}`}
                        checked={isModuleFullySelected(module.key)}
                        onCheckedChange={(checked) => handleSelectAllModule(module.key, checked)}
                      />
                      <Label htmlFor={`select-all-${module.key}`} className="text-sm font-medium text-emerald-600">
                        Chọn tất cả
                      </Label>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {module.permissions.map((permission) => (
                      <div key={permission.key} className="flex items-center space-x-2">
                        <Checkbox
                          id={`${module.key}-${permission.key}`}
                          checked={formData.permissions[module.key]?.[permission.key] || false}
                          onCheckedChange={(checked) => 
                            handlePermissionChange(module.key, permission.key, checked)
                          }
                        />
                        <Label 
                          htmlFor={`${module.key}-${permission.key}`} 
                          className="text-sm cursor-pointer"
                        >
                          {permission.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isSubmitting}>
              <Save className="w-4 h-4 mr-2" />
              {isSubmitting ? 'Đang lưu...' : (role ? 'Cập nhật' : 'Tạo mới')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
