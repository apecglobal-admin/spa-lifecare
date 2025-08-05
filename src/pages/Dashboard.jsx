
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  Calendar,
  TrendingUp,
  UserCheck,
  Building,
  Package,
  BarChart2,
  LineChart,
  Table,
  Building2,
  User,
  Percent // Added Percent icon for commission stat
} from "lucide-react";
import { Customer } from "@/api/entities";
import { Appointment } from "@/api/entities";
import { Transaction } from "@/api/entities";
import { Employee } from "@/api/entities";
import { Room } from "@/api/entities";
import { CustomerPackage } from "@/api/entities";
import { useAuth } from "../components/auth/AuthProvider";
import { useBranch } from "../components/branch/BranchContext";
import {
  format,
  isToday,
  startOfMonth,
  subDays,
  eachDayOfInterval,
  endOfDay,
  isSameDay,
  startOfWeek,
  endOfWeek,
  isWithinInterval,
  endOfMonth,
  startOfQuarter, // Added for new time filter
  endOfQuarter,   // Added for new time filter
  startOfYear,    // Added for new time filter
  endOfYear,      // Added for new time filter
  subMonths,      // Added for new time filter
  subQuarters,    // Added for new time filter
  subYears        // Added for new time filter
} from "date-fns";
import { vi } from 'date-fns/locale'; // Import locale for month names
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Added for time filter

import RevenueChart from "../components/dashboard/RevenueChart";
import AppointmentStatusChart from "../components/dashboard/AppointmentStatusChart";
import EmployeeRevenueChart from "../components/reports/EmployeeRevenueChart";
import EmployeeRevenueReportTable from "../components/reports/EmployeeRevenueReportTable";

export default function Dashboard() {
  const { selectedBranch } = useBranch();
  const { user, lifeCareUser, isLoading: isAuthLoading } = useAuth();

  // Thêm state cho bộ lọc thời gian
  const [timeFilter, setTimeFilter] = useState('current_month');
  const [customMonth, setCustomMonth] = useState('');
  const [customQuarter, setCustomQuarter] = useState('');
  const [customYear, setCustomYear] = useState('');

  const [stats, setStats] = useState({
    totalCustomers: 0,
    todayAppointments: 0,
    monthlyRevenue: 0,
    activeEmployees: 0,
    availableRooms: 0,
    activePackages: 0
  });

  const [employeeStats, setEmployeeStats] = useState({
    weeklyAppointments: 0,
    monthlyRevenue: 0, // Revenue from services performed
    monthlyCommission: 0, // Total commission (services + package sales)
    customersServed: 0
  });

  const [chartData, setChartData] = useState({
    revenue: [],
    appointmentStatus: {}
  });
  const [employeeRevenueData, setEmployeeRevenueData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // **FIX**: The `isAdmin` check is now simpler and more robust.
  // We only check for the `isSuperAdmin` flag. The `role` check was unreliable.
  const isAdmin = lifeCareUser?.isSuperAdmin;
  const isEmployee = !!lifeCareUser?.employeeInfo;
  const shouldShowEmployeeStats = !isAdmin && isEmployee;

  const [revenueViewType, setRevenueViewType] = useState('line');
  const [employeeChartViewType, setEmployeeChartViewType] = useState('bar');

  // **DEBUG**: Log để kiểm tra thông tin user
  console.log('=== DASHBOARD DEBUG ===');
  console.log('user:', user);
  console.log('lifeCareUser:', lifeCareUser);
  console.log('user.email:', user?.email);
  console.log('lifeCareUser.role:', lifeCareUser?.role);
  console.log('lifeCareUser.isSuperAdmin:', lifeCareUser?.isSuperAdmin);
  console.log('lifeCareUser.employeeInfo:', lifeCareUser?.employeeInfo);
  console.log('isAdmin:', isAdmin);
  console.log('isEmployee (based on lifeCareUser.employeeInfo):', isEmployee);
  console.log('shouldShowEmployeeStats:', shouldShowEmployeeStats);
  console.log('======================');

  // New function to determine the time range based on filter
  const getTimeRange = () => {
    const now = new Date();

    switch (timeFilter) {
      case 'current_week':
        return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
      case 'current_month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'current_quarter':
        return { start: startOfQuarter(now), end: endOfQuarter(now) };
      case 'current_year':
        return { start: startOfYear(now), end: endOfYear(now) };
      case 'custom_month':
        if (customMonth) {
          const [year, month] = customMonth.split('-');
          const date = new Date(parseInt(year), parseInt(month) - 1, 1);
          return { start: startOfMonth(date), end: endOfMonth(date) };
        }
        return { start: startOfMonth(now), end: endOfMonth(now) }; // Fallback to current month if no custom month selected
      case 'custom_quarter':
        if (customQuarter) {
          const [year, quarter] = customQuarter.split('-Q');
          // Quarters are 0-indexed for month: Q1=month 0, Q2=month 3, Q3=month 6, Q4=month 9
          const date = new Date(parseInt(year), (parseInt(quarter) - 1) * 3, 1);
          return { start: startOfQuarter(date), end: endOfQuarter(date) };
        }
        return { start: startOfQuarter(now), end: endOfQuarter(now) }; // Fallback to current quarter
      case 'custom_year':
        if (customYear) {
          const date = new Date(parseInt(customYear), 0, 1);
          return { start: startOfYear(date), end: endOfYear(date) };
        }
        return { start: startOfYear(now), end: endOfYear(now) }; // Fallback to current year
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) }; // Default to current month
    }
  };

  // **UPDATE**: Chỉ hiển thị các tháng trong năm nay
  const generatePastMonths = () => {
    const months = [];
    const year = new Date().getFullYear();
    for (let i = 11; i >= 0; i--) { // Lặp từ tháng 12 về tháng 1
      const date = new Date(year, i, 1);
      const value = format(date, 'yyyy-MM');
      const label = format(date, 'MMMM yyyy', { locale: vi }); // Dùng locale tiếng Việt
      months.push({ value, label });
    }
    return months;
  };

  // **UPDATE**: Chỉ hiển thị các quý trong năm nay
  const generatePastQuarters = () => {
    const quarters = [];
    const year = new Date().getFullYear();
    for (let i = 4; i >= 1; i--) {
      const value = `${year}-Q${i}`;
      const label = `Quý ${i}/${year}`;
      quarters.push({ value, label });
    }
    return quarters;
  };

  // **UPDATE**: Chỉ hiển thị năm nay và năm trước
  const generatePastYears = () => {
    const years = [];
    const currentYear = new Date().getFullYear();
    years.push({ value: currentYear.toString(), label: `Năm ${currentYear}` });
    years.push({ value: (currentYear - 1).toString(), label: `Năm ${currentYear - 1}` });
    return years;
  };

  useEffect(() => {
    // Wait for auth to finish before doing anything
    if (isAuthLoading) {
      setIsLoading(true);
      return;
    }

    if (selectedBranch) {
      loadAllData();
    } else {
      setIsLoading(false);
      resetAllStates();
    }
  }, [selectedBranch, isAuthLoading, lifeCareUser, timeFilter, customMonth, customQuarter, customYear]); // Added new state dependencies

  const resetAllStates = () => {
    setStats({ totalCustomers: 0, todayAppointments: 0, monthlyRevenue: 0, activeEmployees: 0, availableRooms: 0, activePackages: 0 });
    setEmployeeStats({ weeklyAppointments: 0, monthlyRevenue: 0, customersServed: 0, monthlyCommission: 0 });
    setChartData({ revenue: [], appointmentStatus: {} });
    setEmployeeRevenueData([]);
    // Optionally reset time filters, but usually they persist for user convenience
    // setTimeFilter('current_month');
    // setCustomMonth('');
    // setCustomQuarter('');
    // setCustomYear('');
  };

  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const branchFilter = { branch_id: selectedBranch.id };

      // --- Tải dữ liệu toàn chi nhánh ---
      const [
        customers,
        appointments,
        transactions,
        employees,
        rooms,
        customerPackages
      ] = await Promise.all([
        Customer.list().catch(() => []),
        Appointment.filter(branchFilter).catch(() => []),
        Transaction.filter(branchFilter).catch(() => []),
        Employee.filter(branchFilter).catch(() => []),
        Room.filter(branchFilter).catch(() => []),
        CustomerPackage.filter(branchFilter).catch(() => [])
      ]);

      const { start: timeStart, end: timeEnd } = getTimeRange();

      // *** CẬP NHẬT: Tất cả thống kê đều theo bộ lọc thời gian ***
      
      // 1. Khách hàng được tạo trong khoảng thời gian
      const periodCustomers = customers.filter(customer => {
        const createdDate = new Date(customer.created_date);
        return createdDate >= timeStart && createdDate <= endOfDay(timeEnd);
      }).length;

      // 2. Lịch hẹn trong khoảng thời gian (không chỉ hôm nay)
      const periodAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.appointment_date);
        return aptDate >= timeStart && aptDate <= endOfDay(timeEnd);
      }).length;

      // 3. Doanh thu theo khoảng thời gian đã chọn
      const periodRevenue = transactions.filter(t => {
        const txDate = new Date(t.transaction_date);
        return txDate >= timeStart && txDate <= endOfDay(timeEnd) && ['payment', 'package_purchase', 'service_payment'].includes(t.transaction_type);
      }).reduce((sum, t) => sum + (t.amount || 0), 0);

      // 4. Nhân viên hoạt động (có hoạt động trong kỳ)
      const activeEmployeesInPeriod = employees.filter(emp => {
        if (!emp.is_active) return false;
        
        // Kiểm tra xem nhân viên có hoạt động trong kỳ không
        const hasServiceActivity = appointments.some(apt => {
          const aptDate = new Date(apt.appointment_date);
          if (aptDate < timeStart || aptDate > endOfDay(timeEnd)) return false;
          
          return apt.services_performed && apt.services_performed.some(service => 
            service.employee_id === emp.id && service.status === 'completed'
          );
        });

        const hasPackageSalesActivity = customerPackages.some(pkg => {
          const purchaseDate = new Date(pkg.purchase_date);
          if (purchaseDate < timeStart || purchaseDate > endOfDay(timeEnd)) return false;
          return pkg.sales_employee_id === emp.id;
        });
        
        return hasServiceActivity || hasPackageSalesActivity;
      }).length;

      // 5. Phòng được sử dụng trong kỳ
      const usedRoomsInPeriod = new Set();
      appointments.forEach(apt => {
        const aptDate = new Date(apt.appointment_date);
        if (aptDate >= timeStart && aptDate <= endOfDay(timeEnd)) {
          if (apt.services_performed) {
            apt.services_performed.forEach(service => {
              if (service.room_id) {
                usedRoomsInPeriod.add(service.room_id);
              }
            });
          }
        }
      });

      // 6. Gói được mua trong kỳ
      const periodPackages = customerPackages.filter(pkg => {
        const purchaseDate = new Date(pkg.purchase_date);
        return purchaseDate >= timeStart && purchaseDate <= endOfDay(timeEnd);
      }).length;

      setStats({
        totalCustomers: periodCustomers,
        todayAppointments: periodAppointments, // Đổi tên nhưng giữ key để không break UI
        monthlyRevenue: periodRevenue,
        activeEmployees: activeEmployeesInPeriod,
        availableRooms: usedRoomsInPeriod.size,
        activePackages: periodPackages
      });

      // Chart data processing (uses timeFilter)
      const dateInterval = eachDayOfInterval({ start: timeStart, end: endOfDay(timeEnd) });
      const dailyRevenue = dateInterval.map(day => {
        const revenue = transactions.filter(t => isSameDay(new Date(t.transaction_date), day) && ['payment', 'package_purchase', 'service_payment'].includes(t.transaction_type)).reduce((sum, t) => sum + (t.amount || 0), 0);
        return { date: format(day, 'dd/MM'), revenue };
      });

      const appointmentStatus = appointments.filter(apt => {
        const aptDate = new Date(apt.appointment_date);
        return aptDate >= timeStart && aptDate <= endOfDay(timeEnd);
      }).reduce((acc, apt) => {
        acc[apt.status || 'scheduled'] = (acc[apt.status || 'scheduled'] || 0) + 1;
        return acc;
      }, {});

      setChartData({ revenue: dailyRevenue, appointmentStatus });

      // Employee revenue data calculation - This section now uses the selected time filter
      const employeeMap = new Map(employees.filter(e => e.is_active).map(emp => [emp.id, {
        employee_id: emp.id,
        employee_name: emp.name,
        position: emp.position,
        appointment_count: 0,
        total_revenue: 0,
        total_commission: 0,
        package_sales_count: 0,
      }]));

      // 1. Calculate revenue & commission from SERVICES (theo bộ lọc thời gian)
      const completedAppointments = appointments.filter(apt => {
        if (apt.status !== 'completed') return false;
        const aptDate = new Date(apt.appointment_date);
        return aptDate >= timeStart && aptDate <= endOfDay(timeEnd);
      });

      completedAppointments.forEach(apt => {
        if (apt.services_performed && Array.isArray(apt.services_performed)) {
          apt.services_performed.forEach(service => {
            if (service.employee_id && employeeMap.has(service.employee_id) && service.status === 'completed') {
              const empData = employeeMap.get(service.employee_id);
              empData.appointment_count += 1;
              empData.total_revenue += service.final_price || 0;
              empData.total_commission += service.commission_amount || 0;
            }
          });
        }
      });

      // 2. Calculate commission from PACKAGE SALES (theo bộ lọc thời gian)
      const packagesSoldInPeriod = customerPackages.filter(p => {
        const purchaseDate = new Date(p.purchase_date);
        return purchaseDate >= timeStart && purchaseDate <= endOfDay(timeEnd);
      });

      packagesSoldInPeriod.forEach(pkg => {
        if (pkg.sales_employee_id && employeeMap.has(pkg.sales_employee_id)) {
          const empData = employeeMap.get(pkg.sales_employee_id);
          empData.package_sales_count += 1;
          empData.total_commission += pkg.sales_commission_amount || 0;
        }
      });

      setEmployeeRevenueData(Array.from(employeeMap.values()).sort((a, b) => b.total_revenue - a.total_revenue));

      // --- Tải thống kê cá nhân nếu người dùng là nhân viên và không phải admin ---
      if (shouldShowEmployeeStats && lifeCareUser?.employeeInfo?.id) {
        console.log('Loading employee stats for employee:', lifeCareUser.employeeInfo.name);
        await loadEmployeeStats(lifeCareUser.employeeInfo.id);
      } else {
        console.log('Not loading employee stats. shouldShowEmployeeStats:', shouldShowEmployeeStats, 'lifeCareUser.employeeInfo.id:', lifeCareUser?.employeeInfo?.id);
        setEmployeeStats({ weeklyAppointments: 0, monthlyRevenue: 0, customersServed: 0, monthlyCommission: 0 });
      }
    } catch (error) {
      console.error('Lỗi tải dữ liệu dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadEmployeeStats = async (employeeId) => {
    if (!employeeId || !selectedBranch) {
      console.log('Cannot load employee stats: missing employeeId or selectedBranch');
      return;
    }

    try {
      console.log('Loading employee stats for employee ID:', employeeId, 'in branch:', selectedBranch.id);

      const [allAppointments, allCustomerPackages] = await Promise.all([
        Appointment.list(),
        CustomerPackage.list(),
      ]);

      console.log('Found total appointments:', allAppointments.length);
      console.log('Found total customer packages:', allCustomerPackages.length);

      const { start: timeStart, end: timeEnd } = getTimeRange(); // Sử dụng bộ lọc thời gian cho thống kê cá nhân

      let periodAppointments = 0; // Thay đổi từ weeklyAppointments
      let periodPersonalRevenue = 0;
      let periodCommissionFromServices = 0;
      let periodCommissionFromSales = 0;
      const uniqueCustomerIds = new Set();

      // 1. Stats from services (tất cả đều theo bộ lọc thời gian)
      allAppointments.forEach(apt => {
        const aptDate = new Date(apt.appointment_date);

        if (apt.services_performed && Array.isArray(apt.services_performed)) {
          apt.services_performed.forEach(service => {
            if (service.employee_id === employeeId && apt.branch_id === selectedBranch.id && service.status === 'completed') {

              // Count appointments for the selected period (không còn riêng tuần)
              if (aptDate >= timeStart && aptDate <= endOfDay(timeEnd)) {
                periodAppointments++;
                periodPersonalRevenue += service.final_price || 0;
                periodCommissionFromServices += service.commission_amount || 0;
              }

              // Count unique customers served (theo kỳ được chọn)
              if (apt.customer_id && aptDate >= timeStart && aptDate <= endOfDay(timeEnd)) {
                uniqueCustomerIds.add(apt.customer_id);
              }
            }
          });
        }
      });

      // 2. Stats from package sales (theo bộ lọc thời gian)
      allCustomerPackages.forEach(pkg => {
        if (pkg.sales_employee_id === employeeId && pkg.branch_id === selectedBranch.id) {
          const purchaseDate = new Date(pkg.purchase_date);
          if (purchaseDate >= timeStart && purchaseDate <= endOfDay(timeEnd)) {
            periodCommissionFromSales += pkg.sales_commission_amount || 0;
          }
        }
      });

      const newEmployeeStats = {
        weeklyAppointments: periodAppointments, // Giữ key cũ nhưng giờ là theo period
        monthlyRevenue: periodPersonalRevenue,
        monthlyCommission: periodCommissionFromServices + periodCommissionFromSales,
        customersServed: uniqueCustomerIds.size
      };

      console.log('Calculated employee stats:', newEmployeeStats);
      setEmployeeStats(newEmployeeStats);
    } catch (error) {
      console.error("Lỗi tải thống kê cá nhân:", error);
      setEmployeeStats({ weeklyAppointments: 0, monthlyRevenue: 0, customersServed: 0, monthlyCommission: 0 });
    }
  };

  const getTimeFilterLabel = () => {
    switch (timeFilter) {
      case 'current_week': return 'tuần này';
      case 'current_month': return 'tháng này';
      case 'current_quarter': return 'quý này';
      case 'current_year': return 'năm này';
      case 'custom_month':
        // Ensure customMonth is valid before formatting
        if (customMonth && customMonth.match(/^\d{4}-\d{2}$/)) {
          return `tháng ${format(new Date(customMonth + '-01'), 'MM/yyyy')}`;
        }
        return 'tháng này'; // Fallback
      case 'custom_quarter':
        if (customQuarter && customQuarter.match(/^\d{4}-Q[1-4]$/)) {
          const [year, quarter] = customQuarter.split('-Q');
          return `Q${quarter}/${year}`;
        }
        return 'quý này'; // Fallback
      case 'custom_year':
        return customYear ? `năm ${customYear}` : 'năm này'; // Fallback
      default: return 'tháng này';
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Bảng điều khiển
          </h1>
          <p className="text-slate-600">
            Tổng quan hoạt động của chi nhánh {selectedBranch?.name || '...'} - {getTimeFilterLabel()}
          </p>
        </div>

        {!selectedBranch ? (
          <div className="text-center py-12">
            <p className="text-slate-500">Vui lòng chọn chi nhánh để xem bảng điều khiển</p>
          </div>
        ) : (
          <>
            {/* Bộ lọc thời gian */}
            <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
              <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
                <h3 className="font-medium text-slate-900 min-w-[120px]">Lọc theo thời gian:</h3>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={timeFilter === 'current_week' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_week'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Tuần này
                  </Button>
                  <Button
                    variant={timeFilter === 'current_month' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_month'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Tháng này
                  </Button>
                  <Button
                    variant={timeFilter === 'current_quarter' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_quarter'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Quý này
                  </Button>
                  <Button
                    variant={timeFilter === 'current_year' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_year'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Năm này
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Select value={timeFilter === 'custom_month' ? customMonth : ''} onValueChange={(value) => { setCustomMonth(value); setTimeFilter('custom_month'); setCustomQuarter(''); setCustomYear(''); }}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Chọn tháng" />
                    </SelectTrigger>
                    <SelectContent>
                      {generatePastMonths().map(month => (
                        <SelectItem key={month.value} value={month.value}>
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={timeFilter === 'custom_quarter' ? customQuarter : ''} onValueChange={(value) => { setCustomQuarter(value); setTimeFilter('custom_quarter'); setCustomMonth(''); setCustomYear(''); }}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Chọn quý" />
                    </SelectTrigger>
                    <SelectContent>
                      {generatePastQuarters().map(quarter => (
                        <SelectItem key={quarter.value} value={quarter.value}>
                          {quarter.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={timeFilter === 'custom_year' ? customYear : ''} onValueChange={(value) => { setCustomYear(value); setTimeFilter('custom_year'); setCustomMonth(''); setCustomQuarter(''); }}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Chọn năm" />
                    </SelectTrigger>
                    <SelectContent>
                      {generatePastYears().map(year => (
                        <SelectItem key={year.value} value={year.value}>
                          {year.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Thống kê cá nhân nhân viên - chỉ hiển thị nếu không phải admin và là nhân viên */}
            {shouldShowEmployeeStats && (
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-slate-900 mb-4">📊 Thống kê cá nhân</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-blue-700 mb-1">Lịch hẹn {getTimeFilterLabel()}</p>
                          <p className="text-xl sm:text-2xl font-bold text-blue-800">
                            {isLoading ? <Skeleton className="h-6 w-10" /> : employeeStats.weeklyAppointments}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-blue-600 bg-opacity-20">
                          <Calendar className="w-6 h-6 text-blue-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-emerald-700 mb-1">Doanh thu {getTimeFilterLabel()}</p>
                          <p className="text-xl sm:text-2xl font-bold text-emerald-800">
                            {isLoading ? <Skeleton className="h-6 w-24" /> : `${(employeeStats.monthlyRevenue || 0).toLocaleString('vi-VN')}đ`}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-600 bg-opacity-20">
                          <TrendingUp className="w-6 h-6 text-emerald-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* New card for Total Monthly Commission */}
                  <Card className="relative overflow-hidden bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-orange-700 mb-1">Hoa hồng {getTimeFilterLabel()}</p>
                          <p className="text-xl sm:text-2xl font-bold text-orange-800">
                            {isLoading ? <Skeleton className="h-6 w-24" /> : `${(employeeStats.monthlyCommission || 0).toLocaleString('vi-VN')}đ`}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-orange-600 bg-opacity-20">
                          <Percent className="w-6 h-6 text-orange-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="relative overflow-hidden bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-purple-700 mb-1">Khách hàng phục vụ</p>
                          <p className="text-xl sm:text-2xl font-bold text-purple-800">
                            {isLoading ? <Skeleton className="h-6 w-10" /> : employeeStats.customersServed}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-purple-600 bg-opacity-20">
                          <Users className="w-6 h-6 text-purple-600" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {/* Thống kê chi nhánh */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-slate-900 mb-4">
                {shouldShowEmployeeStats ? '🏢 Thống kê chi nhánh' : '📊 Thống kê tổng quan'}
              </h2>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                <Card className="relative overflow-hidden bg-white border-0 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">Khách hàng mới {getTimeFilterLabel()}</p>
                        <p className="text-xl sm:text-2xl font-bold text-slate-900">
                          {isLoading ? <Skeleton className="h-6 w-10" /> : stats.totalCustomers}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-blue-500 bg-opacity-20 hidden sm:flex">
                        <Users className="w-6 h-6 text-blue-500" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="relative overflow-hidden bg-white border-0 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">Lịch hẹn {getTimeFilterLabel()}</p>
                        <p className="text-xl sm:text-2xl font-bold text-slate-900">
                          {isLoading ? <Skeleton className="h-6 w-10" /> : stats.todayAppointments}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-500 bg-opacity-20 hidden sm:flex">
                        <Calendar className="w-6 h-6 text-emerald-500" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="relative overflow-hidden bg-white border-0 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-500 mb-1">Doanh thu {getTimeFilterLabel()}</p>
                          <p className="text-xl sm:text-2xl font-bold text-slate-900">
                            {isLoading ? <Skeleton className="h-6 w-24" /> : (stats.monthlyRevenue || 0).toLocaleString('vi-VN')}đ
                          </p>
                        </div>
                      <div className="p-3 rounded-xl bg-purple-500 bg-opacity-20 hidden sm:flex">
                        <TrendingUp className="w-6 h-6 text-purple-500" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="relative overflow-hidden bg-white border-0 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">NV hoạt động {getTimeFilterLabel()}</p>
                        <p className="text-xl sm:text-2xl font-bold text-slate-900">
                          {isLoading ? <Skeleton className="h-6 w-10" /> : stats.activeEmployees}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-orange-500 bg-opacity-20 hidden sm:flex">
                        <UserCheck className="w-6 h-6 text-orange-500" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="relative overflow-hidden bg-white border-0 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">Phòng sử dụng {getTimeFilterLabel()}</p>
                        <p className="text-xl sm:text-2xl font-bold text-slate-900">
                          {isLoading ? <Skeleton className="h-6 w-10" /> : stats.availableRooms}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-pink-500 bg-opacity-20 hidden sm:flex">
                        <Building className="w-6 h-6 text-pink-500" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="relative overflow-hidden bg-white border-0 shadow-sm">
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">Gói bán {getTimeFilterLabel()}</p>
                        <p className="text-xl sm:text-2xl font-bold text-slate-900">
                          {isLoading ? <Skeleton className="h-6 w-10" /> : stats.activePackages}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-cyan-500 bg-opacity-20 hidden sm:flex">
                        <Package className="w-6 h-6 text-cyan-500" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Phần biểu đồ */}
            {isLoading ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
                  <CardContent><Skeleton className="h-[300px] w-full" /></CardContent>
                </Card>
              </div>
            ) : (
              <div className="space-y-6">
                <Card className="col-span-1 lg:col-span-2 bg-white border-0 shadow-sm">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                      <CardTitle className="flex items-center gap-2 text-slate-900">
                        <TrendingUp className="w-5 h-5 text-purple-600" />
                        Biểu đồ doanh thu {getTimeFilterLabel()}
                      </CardTitle>
                      <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1">
                        <Button variant={revenueViewType === 'line' ? 'default' : 'ghost'} size="sm" onClick={() => setRevenueViewType('line')} className="flex-1 sm:flex-auto">
                          <LineChart className="w-4 h-4 mr-2" />
                          Đường
                        </Button>
                        <Button variant={revenueViewType === 'bar' ? 'default' : 'ghost'} size="sm" onClick={() => setRevenueViewType('bar')} className="flex-1 sm:flex-auto">
                          <BarChart2 className="w-4 h-4 mr-2" />
                          Cột
                        </Button>
                        <Button variant={revenueViewType === 'table' ? 'default' : 'ghost'} size="sm" onClick={() => setRevenueViewType('table')} className="flex-1 sm:flex-auto">
                          <Table className="w-4 h-4 mr-2" />
                          Bảng
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {revenueViewType === 'table' ? (
                      <div className="overflow-x-auto max-h-[300px]">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50 sticky top-0">
                            <tr>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày</th>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Doanh thu</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {chartData.revenue.map((item, index) => (
                              <tr key={index}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.date}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.revenue.toLocaleString('vi-VN')}đ</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <RevenueChart data={chartData.revenue} type={revenueViewType} />
                    )}
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-6">
                  <Card className="bg-white border-0 shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-slate-900">
                        <User className="w-5 h-5 text-indigo-600" />
                        Trạng thái lịch hẹn
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <AppointmentStatusChart data={chartData.appointmentStatus} />
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                        <CardTitle className="flex items-center gap-2 text-slate-900">
                          <TrendingUp className="w-5 h-5 text-purple-600" />
                          Doanh thu nhân viên
                        </CardTitle>
                        <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1">
                          <Button variant={employeeChartViewType === 'bar' ? 'default' : 'ghost'} size="sm" onClick={() => setEmployeeChartViewType('bar')} className="flex-1 sm:flex-auto">
                            <BarChart2 className="w-4 h-4 mr-2" />
                            Cột
                          </Button>
                          <Button variant={employeeChartViewType === 'line' ? 'default' : 'ghost'} size="sm" onClick={() => setEmployeeChartViewType('line')} className="flex-1 sm:flex-auto">
                            <LineChart className="w-4 h-4 mr-2" />
                            Đường
                          </Button>
                          <Button variant={employeeChartViewType === 'table' ? 'default' : 'ghost'} size="sm" onClick={() => setEmployeeChartViewType('table')} className="flex-1 sm:flex-auto">
                            <Table className="w-4 h-4 mr-2" />
                            Bảng
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {employeeChartViewType === 'table' ? (
                        <div className="max-h-[350px] overflow-y-auto">
                          <EmployeeRevenueReportTable data={employeeRevenueData} isLoading={isLoading} />
                        </div>
                      ) : (
                        <EmployeeRevenueChart
                          data={employeeRevenueData}
                          title=""
                          type={employeeChartViewType}
                        />
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
