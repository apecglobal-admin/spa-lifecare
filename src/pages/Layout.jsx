
import React from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Heart,
  LayoutDashboard,
  Users,
  Calendar,
  Briefcase,
  Building,
  DollarSign,
  BarChart3,
  Settings,
  Package,
  SwitchCamera
} from "lucide-react";
import { createPageUrl } from "@/utils";
import { BranchProvider, useBranch } from "../components/branch/BranchContext";
import BranchSelectorModal from "../components/branch/BranchSelectorModal";
import { AuthProvider, useAuth } from "../components/auth/AuthProvider";
import { hasPermission } from "../components/auth/PermissionGuard";
import { User } from "@/api/entities";
import { Role } from "@/api/entities";
import { AlertProvider } from "../components/shared/AlertContext";
import { NotificationProvider } from "../components/shared/NotificationProvider";
import { SystemSettingsProvider, useSystemSettings } from "../components/shared/SystemSettingsContext";
import NotificationDropdown from "../components/shared/NotificationDropdown";
import BranchManagement from '../components/settings/BranchManagement';

function AppLayout({ children, currentPageName }) {
  const location = useLocation();
  const { selectedBranch, openChangeBranchModal } = useBranch();
  const { permissions, user, lifeCareUser, isLoading: isAuthLoading } = useAuth();
  const { settings: systemSettings, isLoading: isSettingsLoading } = useSystemSettings();
  const [userRole, setUserRole] = React.useState(null);

  React.useEffect(() => {
    const loadUserRole = async () => {
      if (lifeCareUser && lifeCareUser.role_id) {
        try {
          const roles = await Role.list();
          const role = roles.find(r => r.id === lifeCareUser.role_id);
          setUserRole(role);
        } catch (error) {
          console.error('Lỗi tải vai trò người dùng:', error);
        }
      }
    };
    loadUserRole();
  }, [lifeCareUser]);

  const navigationItems = [
    {
      name: "Bảng điều khiển",
      path: createPageUrl("Dashboard"),
      icon: LayoutDashboard,
      module: "dashboard",
      action: "view"
    },
    {
      name: "Khách hàng",
      path: createPageUrl("Customers"),
      icon: Users,
      module: "customers",
      action: "view"
    },
    {
      name: "Lịch hẹn",
      path: createPageUrl("Appointments"),
      icon: Calendar,
      module: "appointments",
      action: "view"
    },
    {
      name: "Dịch vụ",
      path: createPageUrl("Services"),
      icon: Briefcase,
      module: "services",
      action: "view"
    },
    {
      name: "Gói đã mua",
      path: createPageUrl("CustomerPackages"),
      icon: Package,
      module: "customer_packages",
      action: "view"
    },
    {
      name: "Nhân viên",
      path: createPageUrl("Employees"),
      icon: Users,
      module: "employees",
      action: "view"
    },
    {
      name: "Phòng",
      path: createPageUrl("Rooms"),
      icon: Building,
      module: "rooms",
      action: "view"
    },
    {
      name: "Tài chính",
      path: createPageUrl("Financial"),
      icon: DollarSign,
      module: "financial",
      action: "view"
    },
    {
      name: "Báo cáo",
      path: createPageUrl("Reports"),
      icon: BarChart3,
      module: "reports",
      action: "view"
    },
    {
      name: "Cài đặt",
      path: createPageUrl("Settings"),
      icon: Settings,
      module: "settings",
      action: "view"
    }
  ];

  const visibleNavigationItems = navigationItems.filter(item =>
    hasPermission(permissions, item.module, item.action)
  );

  const handleLogout = async () => {
    try {
      await User.logout();
      window.location.reload();
    } catch (error) {
      console.error('Lỗi đăng xuất:', error);
    }
  };

  const companyLogo = systemSettings?.company_logo;
  const companyName = systemSettings?.company_name || 'LifeCare';
  const companyTagline = systemSettings?.company_tagline || 'Quản lý Clinic & Spa';

  return (
    <div className="min-h-screen flex w-full bg-slate-50">
      <Sidebar className="border-r border-slate-200 bg-white">
        <SidebarHeader className="border-b border-slate-100 p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-sm">
              {companyLogo ? (
                <img src={companyLogo} alt={companyName} className="w-8 h-8 rounded-lg object-cover" />
              ) : (
                <Heart className="w-6 h-6 text-white" />
              )}
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 text-lg">{companyName}</h2>
              <p className="text-xs text-slate-500">{companyTagline}</p>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent className="p-4">
          <nav className="space-y-2">
            {visibleNavigationItems.map((item) => {
              const isActive = location.pathname === item.path ||
                             (item.path === createPageUrl("Dashboard") && location.pathname === '/');
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`w-full justify-start gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 flex items-center ${
                    isActive
                      ? 'bg-emerald-100 text-emerald-700 shadow-sm border border-emerald-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </SidebarContent>

        <SidebarFooter className="border-t border-slate-100 p-4 bg-slate-50/50 space-y-4">
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
            <p className="text-xs text-emerald-800 mb-1 font-medium">Chi nhánh hiện tại</p>
            {(lifeCareUser?.isSuperAdmin || hasPermission(permissions, 'branches', 'view')) ? (
              <Button
                variant="ghost"
                className="w-full justify-between h-auto p-2"
                onClick={openChangeBranchModal}
                disabled={isAuthLoading}
              >
                <div className="flex items-center gap-2 text-left">
                  <Building className="w-4 h-4 text-emerald-700" />
                  <span className="font-semibold text-emerald-900">{selectedBranch?.name || 'Chưa chọn'}</span>
                </div>
                <SwitchCamera className="w-4 h-4 text-emerald-600" />
              </Button>
            ) : (
              <div className="flex items-center gap-2 p-2">
                <Building className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-emerald-900">{selectedBranch?.name || 'Chưa chọn'}</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                <span className="text-emerald-700 font-medium text-sm">{user?.full_name?.charAt(0) || 'U'}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-900 text-sm truncate">{user?.full_name}</p>
                <p className="text-xs text-slate-500 truncate">
                  {lifeCareUser?.isSuperAdmin ? 'Super Admin' : (userRole?.name || lifeCareUser?.position || lifeCareUser?.employeeInfo?.position || 'User')}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
            >
              Đăng xuất
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>

      <main className="flex-1 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 lg:hidden">
            <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg transition-colors duration-200" />
            <div className="flex items-center gap-2">
              {companyLogo ? (
                <img src={companyLogo} alt={companyName} className="w-6 h-6 rounded object-cover" />
              ) : (
                <Heart className="w-6 h-6 text-emerald-600" />
              )}
              <h1 className="text-lg font-semibold text-slate-900">{companyName}</h1>
            </div>
          </div>

          {/* Notification Dropdown - Always visible */}
          <div className="ml-auto flex items-center">
            <NotificationDropdown />

          </div>
        </header>

        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

function LayoutWithModal({ children, currentPageName }) {
  return (
    <AlertProvider>
      <SystemSettingsProvider>
        <AuthProvider>
          <BranchProvider>
            <NotificationProvider>
              <SidebarProvider>
                <AppLayout currentPageName={currentPageName}>
                  {children}
                </AppLayout>
                <BranchSelectorModal />
                <BranchManagement />
              </SidebarProvider>
            </NotificationProvider>
          </BranchProvider>
        </AuthProvider>
      </SystemSettingsProvider>
    </AlertProvider>
  );
}

export default LayoutWithModal;
