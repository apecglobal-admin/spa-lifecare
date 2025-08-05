
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings as SettingsIcon, Save, Upload, Building, Calendar, DollarSign, Bell, Shield, Activity, Users, UserCog, Plus, Tag } from "lucide-react";
import { SystemSettings } from "@/api/entities";
import { ActivityLog } from "@/api/entities";
import { User } from "@/api/entities";
import { Branch } from "@/api/entities";
import { Role } from "@/api/entities";
import { UploadFile } from "@/api/integrations";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { useAuth } from "../components/auth/AuthProvider";
import { useBranch } from "../components/branch/BranchContext";
import { useAlert } from "../components/shared/AlertContext";
import { useSystemSettings } from "../components/shared/SystemSettingsContext"; // Import context hook

import UserList from "../components/user-management/UserList";
import UserForm from "../components/user-management/UserForm";
import RoleManager from "../components/roles/RoleManager";
import RoleForm from "../components/roles/RoleForm";

export default function Settings() {
  const { showAlert } = useAlert();
  const { user } = useAuth();
  const { selectedBranch } = useBranch();
  const {
    settings: settingsMap,
    originalSettings,
    isLoading: isSettingsLoading,
    loadSettings: reloadSettings
  } = useSystemSettings(); // Use context

  const [settings, setSettings] = useState({});
  const [activityLogs, setActivityLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true); // This will now reflect context's isLoading
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  const [uploadingImage, setUploadingImage] = useState(null);

  // States for Users and Roles
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [roles, setRoles] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editingRole, setEditingRole] = useState(null);

  // Synchronize local settings state with context settings
  useEffect(() => {
    setSettings(settingsMap);
    setIsLoading(isSettingsLoading);
  }, [settingsMap, isSettingsLoading]);

  useEffect(() => {
    // No need to load settings here anymore, it's handled by SystemSettingsContext
    if (activeTab === "system") {
      loadActivityLogs();
    }
    if (activeTab === "users" || activeTab === "roles") {
      loadUserManagementData();
    }
  }, [activeTab]);

  const loadUserManagementData = async () => {
    try {
      const [usersData, branchesData, rolesData] = await Promise.all([
        User.list('-created_date'),
        Branch.list(),
        Role.list()
      ]);
      setUsers(usersData);
      setBranches(branchesData);
      setRoles(rolesData);
      setFilteredUsers(usersData);
    } catch (error) {
      console.error('Lỗi tải dữ liệu người dùng:', error);
    }
  };

  const loadActivityLogs = async () => {
    try {
      const logs = await ActivityLog.list('-timestamp', 100);
      setActivityLogs(logs);
    } catch (error) {
      console.error('Lỗi tải nhật ký hoạt động:', error);
    }
  };

  const logActivity = async (action, module, description, recordId = null, recordType = null, oldValues = null, newValues = null) => {
    try {
      await ActivityLog.create({
        user_id: user?.id || 'system',
        user_name: user?.full_name || 'System',
        user_email: user?.email || 'system@lifecare.com',
        action,
        module,
        record_id: recordId,
        record_type: recordType,
        description,
        old_values: oldValues,
        new_values: newValues,
        ip_address: 'N/A',
        user_agent: navigator.userAgent,
        branch_id: selectedBranch?.id || null,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Lỗi ghi nhật ký:', error);
    }
  };

  // loadSettings is now handled by the context (reloadSettings)
  // The local initializeDefaultSettings still exists and calls reloadSettings after bulkCreate
  const initializeDefaultSettings = async () => {
    const defaultSettings = [
      // General Settings
      { setting_key: 'company_name', setting_value: 'LifeCare', category: 'general', display_name: 'Tên công ty', setting_type: 'text', display_order: 1 },
      { setting_key: 'company_logo', setting_value: '', category: 'general', display_name: 'Logo công ty', setting_type: 'image', display_order: 2 },
      { setting_key: 'company_tagline', setting_value: 'Quản lý Clinic & Spa', category: 'general', display_name: 'Slogan', setting_type: 'text', display_order: 3 },
      { setting_key: 'company_address', setting_value: '', category: 'general', display_name: 'Địa chỉ công ty', setting_type: 'textarea', display_order: 4 },
      { setting_key: 'company_phone', setting_value: '', category: 'general', display_name: 'Số điện thoại', setting_type: 'text', display_order: 5 },
      { setting_key: 'company_email', setting_value: '', category: 'general', display_name: 'Email công ty', setting_type: 'text', display_order: 6 },
      { setting_key: 'company_website', setting_value: '', category: 'general', display_name: 'Website', setting_type: 'text', display_order: 7 },

      // Business Settings
      { setting_key: 'business_hours_start', setting_value: '08:00', category: 'business', display_name: 'Giờ mở cửa', setting_type: 'text', display_order: 1 },
      { setting_key: 'business_hours_end', setting_value: '20:00', category: 'business', display_name: 'Giờ đóng cửa', setting_type: 'text', display_order: 2 },
      { setting_key: 'time_slot_duration', setting_value: '30', category: 'business', display_name: 'Thời lượng slot (phút)', setting_type: 'number', display_order: 3 },
      { setting_key: 'max_advance_booking', setting_value: '30', category: 'business', display_name: 'Đặt lịch trước tối đa (ngày)', setting_type: 'number', display_order: 4 },
      { setting_key: 'auto_confirm_appointments', setting_value: 'false', category: 'business', display_name: 'Tự động xác nhận lịch hẹn', setting_type: 'boolean', display_order: 5 },
      { setting_key: 'allow_online_booking', setting_value: 'true', category: 'business', display_name: 'Cho phép đặt lịch online', setting_type: 'boolean', display_order: 6 },
      { setting_key: 'cancellation_policy', setting_value: 'Khách hàng có thể hủy lịch trước 24h', category: 'business', display_name: 'Chính sách hủy lịch', setting_type: 'textarea', display_order: 7 },
      { setting_key: 'working_days', setting_value: 'monday,tuesday,wednesday,thursday,friday,saturday', category: 'business', display_name: 'Ngày làm việc', setting_type: 'text', display_order: 8 },

      // Financial Settings
      { setting_key: 'currency', setting_value: 'VND', category: 'financial', display_name: 'Đơn vị tiền tệ', setting_type: 'select', setting_options: ['VND', 'USD'], display_order: 1 },
      { setting_key: 'tax_rate', setting_value: '10', category: 'financial', display_name: 'Thuế VAT (%)', setting_type: 'number', display_order: 2 },
      { setting_key: 'loyalty_points_rate', setting_value: '1', category: 'financial', display_name: 'Điểm thưởng / 1000đ', setting_type: 'number', display_order: 3 },
      { setting_key: 'enable_loyalty_program', setting_value: 'true', category: 'financial', display_name: 'Kích hoạt chương trình khách hàng thân thiết', setting_type: 'boolean', display_order: 4 },
      { setting_key: 'auto_create_invoice', setting_value: 'true', category: 'financial', display_name: 'Tự động tạo hóa đơn', setting_type: 'boolean', display_order: 5 },
      { setting_key: 'payment_methods', setting_value: 'cash,card,bank_transfer', category: 'financial', display_name: 'Phương thức thanh toán', setting_type: 'text', display_order: 6 },
      { setting_key: 'invoice_prefix', setting_value: 'LC', category: 'financial', display_name: 'Tiền tố hóa đơn', setting_type: 'text', display_order: 7 },
      { setting_key: 'receipt_footer', setting_value: 'Cảm ơn quý khách đã sử dụng dịch vụ!', category: 'financial', display_name: 'Chân trang hóa đơn', setting_type: 'textarea', display_order: 8 },

      // Notification Settings
      { setting_key: 'enable_sms_notifications', setting_value: 'true', category: 'notifications', display_name: 'Thông báo SMS', setting_type: 'boolean', display_order: 1 },
      { setting_key: 'enable_email_notifications', setting_value: 'true', category: 'notifications', display_name: 'Thông báo Email', setting_type: 'boolean', display_order: 2 },
      { setting_key: 'reminder_before_hours', setting_value: '24', category: 'notifications', display_name: 'Nhắc nhở trước (giờ)', setting_type: 'number', display_order: 3 },
      { setting_key: 'send_birthday_wishes', setting_value: 'true', category: 'notifications', display_name: 'Gửi lời chúc sinh nhật', setting_type: 'boolean', display_order: 4 },
      { setting_key: 'notification_sound', setting_value: 'true', category: 'notifications', display_name: 'Âm thanh thông báo', setting_type: 'boolean', display_order: 5 },

      // System Settings
      { setting_key: 'items_per_page', setting_value: '20', category: 'system', display_name: 'Số item/trang', setting_type: 'number', display_order: 1 },
      { setting_key: 'date_format', setting_value: 'dd/MM/yyyy', category: 'system', display_name: 'Định dạng ngày', setting_type: 'select', setting_options: ['dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'], display_order: 2 },
      { setting_key: 'time_format', setting_value: '24h', category: 'system', display_name: 'Định dạng giờ', setting_type: 'select', setting_options: ['24h', '12h'], display_order: 3 },
      { setting_key: 'enable_activity_logging', setting_value: 'true', category: 'system', display_name: 'Ghi nhật ký hoạt động', setting_type: 'boolean', display_order: 4 },
      { setting_key: 'log_retention_days', setting_value: '365', category: 'system', display_name: 'Lưu trữ log (ngày)', setting_type: 'number', display_order: 5 },
      { setting_key: 'session_timeout', setting_value: '60', category: 'system', display_name: 'Timeout phiên làm việc (phút)', setting_type: 'number', display_order: 6 },
      { setting_key: 'backup_frequency', setting_value: 'daily', category: 'system', display_name: 'Tần suất sao lưu', setting_type: 'select', setting_options: ['daily', 'weekly', 'monthly'], display_order: 7 }
    ];
    await SystemSettings.bulkCreate(defaultSettings);
    await reloadSettings(); // Reload settings via context after creating defaults
  };

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = async (settingKey, file) => {
    setUploadingImage(settingKey);
    try {
      const { file_url } = await UploadFile({ file });
      handleSettingChange(settingKey, file_url);
    } catch (error) {
      console.error('Lỗi upload ảnh:', error);
      showAlert({ title: "Lỗi", message: "Không thể upload ảnh. Vui lòng thử lại.", type: "error" });
    } finally {
      setUploadingImage(null);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    const updatePromises = [];
    const originalSettingsMap = originalSettings.reduce((acc, s) => {
      acc[s.setting_key] = s;
      return acc;
    }, {});

    const changedSettings = [];
    for (const key in settings) {
      // Convert boolean string back to actual boolean if needed for comparison, or ensure consistent types.
      // For now, comparing string values as they are stored as strings in `settings` state.
      const originalValue = originalSettingsMap[key]?.setting_value;
      const currentValue = settings[key];

      if (currentValue !== originalValue) {
        const settingToUpdate = originalSettingsMap[key];
        if (settingToUpdate) {
          updatePromises.push(
            SystemSettings.update(settingToUpdate.id, { setting_value: currentValue })
          );
          changedSettings.push({
            key,
            oldValue: originalValue,
            newValue: currentValue
          });
        }
      }
    }

    try {
      await Promise.all(updatePromises);

      await logActivity(
        'update',
        'settings',
        `Cập nhật ${changedSettings.length} cài đặt hệ thống`,
        null,
        'SystemSettings',
        { changedSettings: changedSettings.map(c => ({ [c.key]: c.oldValue })) },
        { changedSettings: changedSettings.map(c => ({ [c.key]: c.newValue })) }
      );

      showAlert({ title: "Thành công", message: "Cài đặt đã được lưu thành công!", type: "success" });
      reloadSettings(); // Reload settings via context
    } catch (error) {
      console.error('Lỗi lưu cài đặt:', error);
      showAlert({ title: "Lỗi", message: "Có lỗi xảy ra khi lưu cài đặt.", type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  // User Management Functions
  const handleSaveUser = async (userData) => {
    // The form is now only for editing, so editingUser should always exist.
    if (!editingUser) {
      showAlert({ title: "Hành động không được hỗ trợ", message: "Không thể tạo người dùng mới từ giao diện này.", type: "warning" });
      return;
    }

    try {
      const selectedRole = roles.find(r => r.id === userData.role_id);
      const dataToSave = {
        ...userData,
        permissions: selectedRole ? selectedRole.permissions : {},
      };

      await User.update(editingUser.id, dataToSave);

      setShowUserForm(false);
      setEditingUser(null);
      loadUserManagementData();
      showAlert({ title: "Thành công", message: "Đã cập nhật thông tin người dùng!", type: "success" });
    } catch (error) {
      console.error('Lỗi lưu người dùng:', error);
      showAlert({ title: "Lỗi", message: "Có lỗi xảy ra khi cập nhật người dùng. Vui lòng thử lại.", type: "error" });
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa người dùng này?')) {
      try {
        await User.delete(userId);
        loadUserManagementData();
      } catch (error) {
        console.error('Lỗi xóa người dùng:', error);
      }
    }
  };

  // Role Management Functions
  const handleSaveRole = async (roleData) => {
    try {
      if (editingRole) {
        await Role.update(editingRole.id, roleData);
      } else {
        await Role.create(roleData);
      }
      setShowRoleForm(false);
      setEditingRole(null);
      loadUserManagementData();
    } catch (error) {
      console.error('Lỗi lưu vai trò:', error);
    }
  };

  const handleDeleteRole = async (roleId) => {
    const isRoleInUse = users.some(user => user.role_id === roleId);
    if (isRoleInUse) {
      showAlert({ title: "Lỗi", message: "Không thể xóa vai trò này vì đang có người dùng sử dụng.", type: "error" });
      return;
    }

    if (window.confirm('Bạn có chắc chắn muốn xóa vai trò này?')) {
      try {
        await Role.delete(roleId);
        loadUserManagementData();
      } catch (error) {
        console.error('Lỗi xóa vai trò:', error);
      }
    }
  };

  const renderSettingInput = (setting) => {
    const value = settings[setting.setting_key] || '';
    switch (setting.setting_type) {
      case 'textarea':
        return <Textarea value={value} onChange={(e) => handleSettingChange(setting.setting_key, e.target.value)} placeholder={setting.description} />;
      case 'number':
        return <Input type="number" value={value} onChange={(e) => handleSettingChange(setting.setting_key, e.target.value)} />;
      case 'boolean':
        return <Switch checked={value === 'true'} onCheckedChange={(checked) => handleSettingChange(setting.setting_key, checked.toString())} />;
      case 'select':
        return (
          <Select value={value} onValueChange={(val) => handleSettingChange(setting.setting_key, val)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {setting.setting_options?.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}
            </SelectContent>
          </Select>
        );
      case 'image':
        return (
          <div className="space-y-3">
            {value && <div className="w-20 h-20 border rounded-lg overflow-hidden"><img src={value} alt="Preview" className="w-full h-full object-cover" /></div>}
            <div>
              <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleImageUpload(setting.setting_key, file); }} className="hidden" id={`upload-${setting.setting_key}`} />
              <Button type="button" variant="outline" onClick={() => document.getElementById(`upload-${setting.setting_key}`).click()} disabled={uploadingImage === setting.setting_key}>
                <Upload className="w-4 h-4 mr-2" />
                {uploadingImage === setting.setting_key ? 'Đang upload...' : 'Chọn ảnh'}
              </Button>
            </div>
          </div>
        );
      default:
        return <Input value={value} onChange={(e) => handleSettingChange(setting.setting_key, e.target.value)} placeholder={setting.description} />;
    }
  };

  const tabs = [
    { id: "general", name: "Chung", icon: Building },
    { id: "business", name: "Kinh doanh", icon: Calendar },
    { id: "financial", name: "Tài chính", icon: DollarSign },
    { id: "notifications", name: "Thông báo", icon: Bell },
    { id: "users", name: "Tài khoản", icon: Users },
    { id: "roles", name: "Phân quyền", icon: UserCog },
    { id: "system", name: "Hệ thống & Nhật ký", icon: Shield },
  ];

  const settingsForCurrentTab = originalSettings // Use originalSettings from context for filtering and sorting
    .filter(s => s.category === activeTab)
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  const getActionColor = (action) => {
    switch (action) {
      case 'create': return 'text-green-600 bg-green-50';
      case 'update': return 'text-blue-600 bg-blue-50';
      case 'delete': return 'text-red-600 bg-red-50';
      case 'login': return 'text-purple-600 bg-purple-50';
      case 'logout': return 'text-gray-600 bg-gray-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <PermissionGuard module="settings" action="view">
      <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 mb-2">Cài đặt hệ thống</h1>
              <p className="text-slate-600">Cấu hình các thông số và tùy chọn cho hệ thống</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-4">
            {/* Category Dropdown */}
            <Select value={activeTab} onValueChange={setActiveTab}>
              <SelectTrigger className="w-full sm:w-[250px]">
                <SelectValue>
                  <div className="flex items-center gap-2">
                    {React.createElement(tabs.find(t => t.id === activeTab)?.icon || SettingsIcon, { className: "w-4 h-4" })}
                    {tabs.find(t => t.id === activeTab)?.name || "Danh mục"}
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {tabs.map((tab) => (
                  <PermissionGuard
                    key={tab.id}
                    module={tab.id === "users" ? "users" : tab.id === "roles" ? "roles" : "settings"}
                    action="view"
                    fallback={null}
                  >
                    <SelectItem value={tab.id}>
                      <div className="flex items-center gap-2">
                        <tab.icon className="w-4 h-4" />
                        {tab.name}
                      </div>
                    </SelectItem>
                  </PermissionGuard>
                ))}
              </SelectContent>
            </Select>

            {/* Action Buttons */}
            <div className="flex-grow flex flex-col sm:flex-row gap-2 sm:justify-end">
              {(activeTab === "general" || activeTab === "business" || activeTab === "financial" || activeTab === "notifications" || activeTab === "system") && (
                <PermissionGuard module="settings" action="update">
                  <Button onClick={handleSave} disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto">
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? 'Đang lưu...' : 'Lưu cài đặt'}
                  </Button>
                </PermissionGuard>
              )}
              {activeTab === "roles" && (
                <PermissionGuard module="roles" action="create">
                  <Button
                    onClick={() => {
                      setEditingRole(null);
                      setShowRoleForm(true);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Thêm vai trò
                  </Button>
                </PermissionGuard>
              )}
            </div>
          </div>

          {/* Content */}
          <Card className="bg-white">
            <CardContent className="p-6">
              {isLoading ? ( // Use local isLoading which is synced with context's isSettingsLoading
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
                  <p className="text-slate-600">Đang tải cài đặt...</p>
                </div>
              ) : (
                <>
                  {activeTab === "users" && (
                    <PermissionGuard module="users" action="view">
                      <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-500 text-blue-800 rounded-r-lg">
                        <p className="font-bold">Hướng dẫn thêm người dùng mới</p>
                        <p className="text-sm">Để mời người dùng mới, vui lòng truy cập mục quản lý "Người dùng & Quyền" (Users & Permissions) trong không gian làm việc (workspace) của bạn và sử dụng chức năng "Mời thành viên" (Invite User).</p>
                      </div>
                      <UserList
                        users={filteredUsers}
                        roles={roles}
                        branches={branches}
                        onEdit={(user) => {setEditingUser(user); setShowUserForm(true);}}
                        onDelete={handleDeleteUser}
                        isLoading={isLoading}
                      />
                    </PermissionGuard>
                  )}

                  {activeTab === "roles" && (
                    <PermissionGuard module="roles" action="view">
                      <RoleManager
                        roles={roles}
                        onEdit={(role) => {setEditingRole(role); setShowRoleForm(true);}}
                        onDelete={handleDeleteRole}
                        isLoading={isLoading}
                      />
                    </PermissionGuard>
                  )}

                  {(activeTab === "general" || activeTab === "business" || activeTab === "financial" || activeTab === "notifications" || activeTab === "system") && (
                    <div className="space-y-8">
                      {/* Settings Section */}
                      <div className="space-y-6">
                        <h3 className="text-lg font-semibold text-slate-900">
                          Cài đặt {tabs.find(t => t.id === activeTab)?.name.toLowerCase()}
                        </h3>
                        {settingsForCurrentTab.length > 0 ? (
                          <div className="grid gap-6">
                            {settingsForCurrentTab.map((setting) => (
                              <div key={setting.setting_key} className="space-y-2">
                                <Label htmlFor={setting.setting_key} className="text-sm font-medium">
                                  {setting.display_name}
                                </Label>
                                {renderSettingInput(setting)}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-slate-500">
                            Chưa có cài đặt nào trong danh mục này
                          </div>
                        )}
                      </div>

                      {/* Activity Logs - Only show for system tab */}
                      {activeTab === "system" && (
                        <div className="border-t pt-8">
                          <div className="flex items-center gap-2 mb-4">
                            <Activity className="w-5 h-5 text-emerald-600" />
                            <h3 className="text-lg font-semibold text-slate-900">Nhật ký hoạt động</h3>
                            <Button variant="outline" size="sm" onClick={loadActivityLogs}>
                              Làm mới
                            </Button>
                          </div>

                          <div className="space-y-3 max-h-96 overflow-y-auto">
                            {activityLogs.length === 0 ? (
                              <p className="text-slate-500 text-center py-4">Chưa có hoạt động nào được ghi lại.</p>
                            ) : (
                              activityLogs.map((log) => (
                                <div key={log.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                                  <div className={`px-2 py-1 rounded text-xs font-medium ${getActionColor(log.action)}`}>
                                    {log.action.toUpperCase()}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm text-slate-900">
                                      <span className="font-medium">{log.user_name}</span> {log.description}
                                    </p>
                                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                      <span>{log.module}</span>
                                      <span>•</span>
                                      <span>{new Date(log.timestamp).toLocaleString('vi-VN')}</span>
                                      {log.branch_id && (
                                        <>
                                          <span>•</span>
                                          <span>Chi nhánh: {log.branch_id}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* User Form */}
      {showUserForm && (
        <PermissionGuard module="users" action={editingUser ? 'update' : 'create'}>
          <UserForm
            user={editingUser}
            roles={roles}
            branches={branches}
            onSave={handleSaveUser}
            onCancel={() => { setShowUserForm(false); setEditingUser(null); }}
          />
        </PermissionGuard>
      )}

      {/* Role Form */}
      {showRoleForm && (
        <PermissionGuard module="roles" action={editingRole ? 'update' : 'create'}>
          <RoleForm
            role={editingRole}
            onSave={handleSaveRole}
            onCancel={() => { setShowRoleForm(false); setEditingRole(null);}}
          />
        </PermissionGuard>
      )}
    </PermissionGuard>
  );
}
