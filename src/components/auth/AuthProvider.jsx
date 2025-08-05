import React, { createContext, useState, useEffect, useContext } from 'react';
import { User } from '@/api/entities';
import { Role } from '@/api/entities';
import { Employee } from '@/api/entities';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [lifeCareUser, setLifeCareUser] = useState(null);
  const [permissions, setPermissions] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      setIsLoading(true);
      try {
        const currentUser = await User.me();
        setUser(currentUser);

        const detailedUser = await User.get(currentUser.id);

        if (currentUser.email) {
          // 1. Log email đang đăng nhập
          const userEmail = currentUser.email.trim().toLowerCase();
          console.log('--- DEBUG START ---');
          console.log('1. Email người dùng đang đăng nhập:', userEmail);

          // 2. Lấy và log toàn bộ danh sách nhân viên
          const allEmployees = await Employee.list();
          console.log('2. Toàn bộ danh sách nhân viên từ CSDL:', allEmployees);

          // 3. Thêm log chi tiết cho việc so sánh email
          console.log('3. Chi tiết so sánh email:');
          allEmployees.forEach((emp, index) => {
            if (emp.email) {
              const empEmail = emp.email.trim().toLowerCase();
              const isMatch = empEmail === userEmail;
              console.log(`   - Nhân viên ${index}: "${empEmail}" === "${userEmail}" = ${isMatch}`);
            }
          });

          // 4. Tìm kiếm nhân viên bằng cách khác
          const foundEmployee = allEmployees.find(emp => {
            if (!emp.email) return false;
            const empEmail = emp.email.trim().toLowerCase();
            return empEmail === userEmail;
          });

          if (foundEmployee) {
            console.log("[AUTH] ✅ ĐÃ TÌM THẤY nhân viên trùng khớp:", foundEmployee);
            detailedUser.employeeInfo = foundEmployee;
          } else {
            console.log("[AUTH] ❌ KHÔNG TÌM THẤY nhân viên nào có email trùng khớp.");
          }
          
          console.log('--- DEBUG END ---');
        } else {
          console.log("[AUTH] Người dùng không có email.");
        }

        setLifeCareUser(detailedUser);

        // Load permissions
        if (detailedUser.isSuperAdmin) {
          const allPermissions = {
            dashboard: { view: true },
            customers: { view: true, create: true, update: true, delete: true },
            appointments: { view: true, create: true, update: true, delete: true, checkin: true },
            services: { view: true, create: true, update: true, delete: true },
            customer_packages: { view: true, create: true, update: true, delete: true },
            employees: { view: true, create: true, update: true, delete: true },
            rooms: { view: true, create: true, update: true, delete: true },
            financial: { view: true, create: true, update: true, delete: true },
            reports: { view: true },
            settings: { view: true, update: true },
            branches: { view: true, create: true, update: true, delete: true },
            users: { view: true, create: true, update: true, delete: true },
            roles: { view: true, create: true, update: true, delete: true },
          };
          setPermissions(allPermissions);
        } else if (detailedUser.role_id) {
          const role = await Role.get(detailedUser.role_id);
          setPermissions(role?.permissions || {});
        } else {
          setPermissions({});
        }

      } catch (error) {
        console.error("[AUTH] Lỗi khởi tạo xác thực:", error);
        setUser(null);
        setLifeCareUser(null);
        setPermissions({});
      } finally {
        setIsLoading(false);
      }
    };
    initializeAuth();
  }, []);

  const value = { user, lifeCareUser, permissions, isLoading };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};