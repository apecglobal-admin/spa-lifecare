
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useBranch } from '../components/branch/BranchContext';
import { Transaction } from '@/api/entities';
import { Appointment } from '@/api/entities';
import { Employee } from '@/api/entities';
import { CustomerPackage } from '@/api/entities';
import { Download, BarChart2, LineChart, Table, Users, Calendar, TrendingUp, Upload, Package } from 'lucide-react';
import { format, subDays, startOfDay, endOfDay, eachDayOfInterval, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfQuarter, endOfQuarter, startOfYear, endOfYear, subMonths, subQuarters, subYears } from 'date-fns';
import { vi } from 'date-fns/locale';
import { PermissionGuard } from '../components/auth/PermissionGuard';
import RevenueReportChart from '../components/reports/RevenueReportChart';
import EmployeeRevenueReportTable from '../components/reports/EmployeeRevenueReportTable';
import EmployeeRevenueChart from '../components/reports/EmployeeRevenueChart';
import { Pagination } from "../components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


const downloadCSV = (data, filename = 'report.csv') => {
  if (!data || data.length === 0) {
    alert('Không có dữ liệu để xuất.');
    return;
  }
  
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row => 
      headers.map(fieldName => {
        const value = row[fieldName];
        const formattedValue = typeof value === 'number' ? value.toLocaleString('vi-VN') : (value === null || value === undefined ? '' : String(value));
        return `"${formattedValue.replace(/"/g, '""')}"`; 
      }).join(',')
    )
  ];

  const csvString = `\uFEFF${csvRows.join('\r\n')}`;
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export default function Reports() {
  const { selectedBranch } = useBranch();
  const [reportType, setReportType] = useState('overall_revenue');
  const [timeFilter, setTimeFilter] = useState('current_month'); // Cập nhật bộ lọc thời gian mặc định
  const [customMonth, setCustomMonth] = useState('');
  const [customQuarter, setCustomQuarter] = useState('');
  const [customYear, setCustomYear] = useState('');
  
  const [overallReportData, setOverallReportData] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [employeeReportData, setEmployeeReportData] = useState([]);
  const [monthlyDailyReportData, setMonthlyDailyReportData] = useState([]);
  const [employeeDailyReportData, setEmployeeDailyReportData] = useState([]);
  const [packageSalesReportData, setPackageSalesReportData] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [viewType, setViewType] = useState('bar');
  const [employeeViewType, setEmployeeViewType] = useState('bar');

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [paginatedData, setPaginatedData] = useState([]);

  // Thêm các hàm tạo danh sách thời gian
  const generatePastMonths = () => {
    const months = [];
    const now = new Date();
    // Generate months for the last 2 years
    for (let i = 0; i < 24; i++) { 
      const date = subMonths(now, i);
      const value = format(date, 'yyyy-MM');
      const label = format(date, 'MMMM yyyy', { locale: vi });
      months.push({ value, label });
    }
    return months;
  };

  const generatePastQuarters = () => {
    const quarters = [];
    const now = new Date();
    // Generate quarters for the last 2 years (8 quarters)
    for (let i = 0; i < 8; i++) { 
      const date = subQuarters(now, i);
      const year = format(date, 'yyyy');
      const quarterNum = Math.floor(date.getMonth() / 3) + 1; // 1-indexed quarter
      const value = `${year}-Q${quarterNum}`;
      const label = `Quý ${quarterNum}/${year}`;
      quarters.push({ value, label });
    }
    return quarters;
  };

  const generatePastYears = () => {
    const years = [];
    const currentYear = new Date().getFullYear();
    // Generate years for the last 5 years
    for (let i = 0; i < 5; i++) { 
      const year = currentYear - i;
      years.push({ value: year.toString(), label: `Năm ${year}` });
    }
    return years;
  };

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
        return { start: startOfMonth(now), end: endOfMonth(now) }; // Fallback to current month if customMonth not set
      case 'custom_quarter':
        if (customQuarter) {
          const [year, quarter] = customQuarter.split('-Q');
          const date = new Date(parseInt(year), (parseInt(quarter) - 1) * 3, 1); // Quarter starts at month 0, 3, 6, 9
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

  const getTimeFilterLabel = () => {
    switch (timeFilter) {
      case 'current_week': return 'tuần này';
      case 'current_month': return 'tháng này';
      case 'current_quarter': return 'quý này';
      case 'current_year': return 'năm này';
      case 'custom_month':
        if (customMonth && customMonth.match(/^\d{4}-\d{2}$/)) {
          return `tháng ${format(new Date(customMonth + '-01'), 'MM/yyyy')}`;
        }
        return 'tháng này'; // Fallback
      case 'custom_quarter':
        if (customQuarter && customQuarter.match(/^\d{4}-Q[1-4]$/)) {
          const [year, quarter] = customQuarter.split('-Q');
          return `quý ${quarter}/${year}`;
        }
        return 'quý này'; // Fallback
      case 'custom_year':
        return customYear ? `năm ${customYear}` : 'năm này';
      default: return 'tháng này'; // Default label
    }
  };

  const fetchOverallRevenueReport = useCallback(async () => {
    if (!selectedBranch) return;
    setIsLoading(true);
    try {
      const [transactions, customerPackages] = await Promise.all([
        Transaction.filter({ branch_id: selectedBranch.id }, '-transaction_date'),
        CustomerPackage.filter({ branch_id: selectedBranch.id }, '-purchase_date'),
      ]);

      const { start: timeStart, end: timeEnd } = getTimeRange();
      
      const allRevenueData = [];
      transactions.forEach(t => {
        if (['payment', 'package_purchase', 'service_payment'].includes(t.transaction_type)) {
          const txDate = new Date(t.transaction_date);
          if (txDate >= startOfDay(timeStart) && txDate <= endOfDay(timeEnd)) {
            allRevenueData.push({
              'Mã Giao dịch': t.id || '',
              'Ngày': t.transaction_date ? format(new Date(t.transaction_date), 'dd/MM/yyyy') : '',
              'Khách hàng': t.customer_name || '',
              'Mô tả': t.description || '',
              'Số tiền (VND)': t.amount || 0,
              'Phương thức': t.payment_method === "cash" ? "Tiền mặt" : t.payment_method === "card" ? "Thẻ" : t.payment_method === "bank_transfer" ? "Chuyển khoản" : "Chưa xác định",
              'Loại': t.transaction_type === 'package_purchase' ? 'Mua gói' : t.transaction_type === 'service_payment' ? 'Thanh toán dịch vụ' : 'Thanh toán'
            });
          }
        }
      });
      
      customerPackages.forEach(pkg => {
        const hasTransaction = transactions.some(t => t.package_id === pkg.id && t.transaction_type === 'package_purchase');
        if (!hasTransaction && pkg.purchase_date) {
          const pkgDate = new Date(pkg.purchase_date);
          if (pkgDate >= startOfDay(timeStart) && pkgDate <= endOfDay(timeEnd)) {
            allRevenueData.push({
              'Mã Giao dịch': `PKG-${pkg.id}`,
              'Ngày': format(pkgDate, 'dd/MM/yyyy'),
              'Khách hàng': pkg.customer_name || '',
              'Mô tả': `Mua gói ${pkg.package_name || 'không tên'}`,
              'Số tiền (VND)': pkg.total_price || 0,
              'Phương thức': 'N/A',
              'Loại': 'Mua gói'
            });
          }
        }
      });
      
      allRevenueData.sort((a, b) => {
        const parseDate = (dateStr) => {
          if (!dateStr) return new Date(0);
          const [day, month, year] = dateStr.split('/');
          return new Date(`${year}-${month}-${day}`);
        };
        const dateA = parseDate(a['Ngày']);
        const dateB = parseDate(b['Ngày']);
        return dateB.getTime() - dateA.getTime();
      });
      setOverallReportData(allRevenueData);

      // Update chart data based on time filter
      const dateInterval = eachDayOfInterval({ start: timeStart, end: timeEnd });
      const dailyRevenue = dateInterval.map(day => {
          let revenue = 0;
          const dayStart = startOfDay(day);
          const dayEnd = endOfDay(day);
          
          transactions.forEach(t => {
              if (t.transaction_date) {
                const txDate = new Date(t.transaction_date);
                if (['payment', 'package_purchase', 'service_payment'].includes(t.transaction_type) && txDate >= dayStart && txDate <= dayEnd) {
                    revenue += t.amount || 0;
                }
              }
          });
          customerPackages.forEach(pkg => {
              if (pkg.purchase_date) {
                const pkgDate = new Date(pkg.purchase_date);
                const hasTx = transactions.some(t => 
                    t.package_id === pkg.id && 
                    t.transaction_type === 'package_purchase' && 
                    t.transaction_date && 
                    new Date(t.transaction_date) >= dayStart && 
                    new Date(t.transaction_date) <= dayEnd
                );
                if (!hasTx && pkgDate >= dayStart && pkgDate <= dayEnd) {
                    revenue += pkg.total_price || 0;
                }
              }
          });
          
          return { date: format(day, 'dd/MM'), revenue };
      });
      setChartData(dailyRevenue);

    } catch (error) {
      console.error('Lỗi tải báo cáo doanh thu tổng quan:', error);
      setOverallReportData([]);
      setChartData([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch, timeFilter, customMonth, customQuarter, customYear]); // Added custom time filter dependencies

  const fetchEmployeeRevenueReport = useCallback(async () => {
    if (!selectedBranch) return;
    setIsLoading(true);
    try {
      const [allAppointments, employees, customerPackages] = await Promise.all([
        Appointment.list(),
        Employee.filter({ branch_id: selectedBranch.id, is_active: true }),
        CustomerPackage.list(),
      ]);

      const { start: timeStart, end: timeEnd } = getTimeRange(); // Apply time filter
      
      const employeeMap = new Map(employees.map(emp => [emp.id, {
        employee_id: emp.id,
        employee_name: emp.name,
        position: emp.position,
        appointment_count: 0,
        package_sales_count: 0,
        total_revenue_from_services: 0,
        total_commission_from_services: 0,
        total_commission_from_sales: 0,
        total_commission: 0,
      }]));

      // 1. Calculate from SERVICES
      allAppointments.forEach(apt => {
        // Only consider appointments for the selected branch and within the time range
        const aptDate = new Date(apt.appointment_date);
        if (apt.branch_id === selectedBranch.id && aptDate >= startOfDay(timeStart) && aptDate <= endOfDay(timeEnd) && apt.services_performed && Array.isArray(apt.services_performed)) {
          apt.services_performed.forEach(service => {
            if (service.employee_id && employeeMap.has(service.employee_id) && service.status === 'completed') {
              const employeeData = employeeMap.get(service.employee_id);
              employeeData.appointment_count += 1;
              employeeData.total_revenue_from_services += service.final_price || 0;
              employeeData.total_commission_from_services += service.commission_amount || 0;
            }
          });
        }
      });
      
      // 2. Calculate from PACKAGE SALES
      customerPackages.forEach(pkg => {
        // Only consider packages for the selected branch and if a sales employee is assigned, and within time range
        const pkgDate = new Date(pkg.purchase_date);
        if (pkg.branch_id === selectedBranch.id && pkg.sales_employee_id && employeeMap.has(pkg.sales_employee_id) && pkgDate >= startOfDay(timeStart) && pkgDate <= endOfDay(timeEnd)) {
           const employeeData = employeeMap.get(pkg.sales_employee_id);
           employeeData.package_sales_count += 1;
           employeeData.total_commission_from_sales += pkg.sales_commission_amount || 0;
        }
      });
      
      // 3. Combine and format data
      const reportData = Array.from(employeeMap.values())
          .map(e => ({
            ...e,
            total_commission: e.total_commission_from_services + e.total_commission_from_sales,
            // For chart/table components that expect 'total_revenue' from services
            total_revenue: e.total_revenue_from_services, 
          }))
          .filter(e => e.appointment_count > 0 || e.package_sales_count > 0 || e.total_revenue_from_services > 0 || e.total_commission_from_sales > 0) // Filter out employees with no activity
          .sort((a, b) => (b.total_revenue_from_services + b.total_commission_from_sales) - (a.total_revenue_from_services + a.total_commission_from_sales)); // Sort by overall contribution


      setEmployeeReportData(reportData);

    } catch (error) {
      console.error('Lỗi tải báo cáo doanh thu nhân viên:', error);
      setEmployeeReportData([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch, timeFilter, customMonth, customQuarter, customYear]); // Added custom time filter dependencies

  const fetchMonthlyDailyReport = useCallback(async () => {
    if (!selectedBranch) return;
    setIsLoading(true);
    try {
      const currentMonth = new Date();
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);
      
      const [transactions, customerPackages] = await Promise.all([
        Transaction.filter({ branch_id: selectedBranch.id }, '-transaction_date'),
        CustomerPackage.filter({ branch_id: selectedBranch.id }, '-purchase_date'),
      ]);

      const dateInterval = eachDayOfInterval({ start: monthStart, end: monthEnd });
      const dailyData = dateInterval.map(day => {
        let revenue = 0;
        const dayStart = startOfDay(day);
        const dayEnd = endOfDay(day);
        
        transactions.forEach(t => {
          if (t.transaction_date) {
            const txDate = new Date(t.transaction_date);
            if (['payment', 'package_purchase', 'service_payment'].includes(t.transaction_type) && txDate >= dayStart && txDate <= dayEnd) {
              revenue += t.amount || 0;
            }
          }
        });

        customerPackages.forEach(pkg => {
          if (pkg.purchase_date) {
            const pkgDate = new Date(pkg.purchase_date);
            const hasTx = transactions.some(t => 
              t.package_id === pkg.id && 
              t.transaction_type === 'package_purchase' && 
              t.transaction_date && 
              new Date(t.transaction_date) >= dayStart && 
              new Date(t.transaction_date) <= dayEnd
            );
            if (!hasTx && pkgDate >= dayStart && pkgDate <= dayEnd) {
              revenue += pkg.total_price || 0;
            }
          }
        });

        return {
          'Ngày': format(day, 'dd/MM/yyyy'),
          'Thứ': format(day, 'EEEE', { locale: { localize: { day: (n) => ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][n] } } }),
          'Doanh thu (VND)': revenue,
          'Chi nhánh': selectedBranch.name
        };
      });

      setMonthlyDailyReportData(dailyData);
    } catch (error) {
      console.error('Lỗi tải báo cáo doanh thu hàng ngày:', error);
      setMonthlyDailyReportData([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch]);

  const fetchEmployeeDailyReport = useCallback(async () => {
    if (!selectedBranch) return;
    setIsLoading(true);
    try {
      const currentMonth = new Date();
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);
      
      const [allAppointments, employees, customerPackages] = await Promise.all([
        Appointment.list(),
        Employee.filter({ branch_id: selectedBranch.id, is_active: true }),
        CustomerPackage.list(),
      ]);

      const dateInterval = eachDayOfInterval({ start: monthStart, end: monthEnd });
      const employeeDailyData = [];

      dateInterval.forEach(day => {
        const dayStartStr = format(day, 'yyyy-MM-dd');
        
        employees.forEach(emp => {
          let dayRevenue = 0;
          let dayCommissionFromServices = 0;
          let serviceCount = 0;
          let dayCommissionFromSales = 0;
          let packageSalesCount = 0;

          // 1. From services
          allAppointments.forEach(apt => {
            if (apt.appointment_date === dayStartStr && apt.branch_id === selectedBranch.id && apt.services_performed && Array.isArray(apt.services_performed)) {
              apt.services_performed.forEach(service => {
                if (service.employee_id === emp.id && service.status === 'completed') {
                  serviceCount += 1;
                  dayRevenue += service.final_price || 0;
                  dayCommissionFromServices += service.commission_amount || 0;
                }
              });
            }
          });
          
          // 2. From package sales
          customerPackages.forEach(pkg => {
            if(pkg.branch_id === selectedBranch.id && pkg.sales_employee_id === emp.id && pkg.purchase_date && format(new Date(pkg.purchase_date), 'yyyy-MM-dd') === dayStartStr) {
               packageSalesCount++;
               dayCommissionFromSales += pkg.sales_commission_amount || 0;
            }
          });
          
          if (serviceCount > 0 || packageSalesCount > 0) {
            employeeDailyData.push({
              'Ngày': format(day, 'dd/MM/yyyy'),
              'Nhân viên': emp.name,
              'Chức vụ': emp.position || '',
              'Số ca DV': serviceCount,
              'Số gói bán': packageSalesCount,
              'Doanh thu DV (VND)': dayRevenue,
              'Hoa hồng DV (VND)': dayCommissionFromServices,
              'Hoa hồng gói (VND)': dayCommissionFromSales,
              'Tổng hoa hồng (VND)': dayCommissionFromServices + dayCommissionFromSales,
              'Chi nhánh': selectedBranch.name
            });
          }
        });
      });

      setEmployeeDailyReportData(employeeDailyData.sort((a, b) => {
        const parseDate = (dateStr) => {
          if (!dateStr) return new Date(0);
          const [day, month, year] = dateStr.split('/');
          return new Date(`${year}-${month}-${day}`);
        };
        const dateA = parseDate(a['Ngày']);
        const dateB = parseDate(b['Ngày']);
        return dateB.getTime() - dateA.getTime();
      }));
    } catch (error) {
      console.error('Lỗi tải báo cáo doanh thu nhân viên hàng ngày:', error);
      setEmployeeDailyReportData([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch]);

  const fetchPackageSalesReport = useCallback(async () => {
    if (!selectedBranch) return;
    setIsLoading(true);
    try {
      const packages = await CustomerPackage.filter({ branch_id: selectedBranch.id }, '-purchase_date');
      const employees = await Employee.filter({ branch_id: selectedBranch.id, is_active: true });
      const employeeMap = new Map(employees.map(emp => [emp.id, emp.name]));

      const { start: timeStart, end: timeEnd } = getTimeRange(); // Apply time filter

      const reportData = packages.filter(pkg => {
          if (!pkg.purchase_date) return false;
          const pkgDate = new Date(pkg.purchase_date);
          return pkgDate >= startOfDay(timeStart) && pkgDate <= endOfDay(timeEnd);
      }).map(pkg => ({
        'Mã Gói': pkg.id,
        'Ngày mua': pkg.purchase_date ? format(new Date(pkg.purchase_date), 'dd/MM/yyyy') : '',
        'Tên Gói': pkg.package_name || 'Không tên',
        'Khách hàng': pkg.customer_name || '',
        'Tổng tiền (VND)': pkg.total_price || 0,
        'Nhân viên bán': employeeMap.get(pkg.sales_employee_id) || 'N/A',
        'Hoa hồng bán gói (VND)': pkg.sales_commission_amount || 0,
        'Chi nhánh': selectedBranch.name,
      }));

      reportData.sort((a, b) => {
        const parseDate = (dateStr) => {
          if (!dateStr) return new Date(0);
          const [day, month, year] = dateStr.split('/');
          return new Date(`${year}-${month}-${day}`);
        };
        const dateA = parseDate(a['Ngày mua']);
        const dateB = parseDate(b['Ngày mua']);
        return dateB.getTime() - dateA.getTime();
      });

      setPackageSalesReportData(reportData);
    } catch (error) {
      console.error('Lỗi tải báo cáo doanh thu bán gói:', error);
      setPackageSalesReportData([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch, timeFilter, customMonth, customQuarter, customYear]); // Added custom time filter dependencies


  useEffect(() => {
    if (!selectedBranch) {
        setOverallReportData([]);
        setChartData([]);
        setEmployeeReportData([]);
        setMonthlyDailyReportData([]);
        setEmployeeDailyReportData([]);
        setPackageSalesReportData([]);
        return;
    }

    if (reportType === 'overall_revenue') {
      fetchOverallRevenueReport();
    } else if (reportType === 'employee_revenue') {
      fetchEmployeeRevenueReport();
    } else if (reportType === 'monthly_daily') {
      fetchMonthlyDailyReport();
    } else if (reportType === 'employee_daily') {
      fetchEmployeeDailyReport();
    } else if (reportType === 'package_sales') {
       fetchPackageSalesReport();
    }
  }, [reportType, selectedBranch, timeFilter, customMonth, customQuarter, customYear, fetchOverallRevenueReport, fetchEmployeeRevenueReport, fetchMonthlyDailyReport, fetchEmployeeDailyReport, fetchPackageSalesReport]);

  useEffect(() => {
    let dataToPaginate = [];
    if (reportType === 'overall_revenue') {
      dataToPaginate = overallReportData;
    } else if (reportType === 'employee_revenue') {
      dataToPaginate = employeeReportData;
    } else if (reportType === 'monthly_daily') {
      dataToPaginate = monthlyDailyReportData;
    } else if (reportType === 'employee_daily') {
      dataToPaginate = employeeDailyReportData;
    } else if (reportType === 'package_sales') {
      dataToPaginate = packageSalesReportData;
    }
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedData(dataToPaginate.slice(startIndex, endIndex));
  }, [overallReportData, employeeReportData, monthlyDailyReportData, employeeDailyReportData, packageSalesReportData, currentPage, itemsPerPage, reportType]);

  useEffect(() => {
    setCurrentPage(1);
  }, [reportType, itemsPerPage, timeFilter, customMonth, customQuarter, customYear]); // Added custom time filter dependencies

  const handleExport = () => {
    const currentDate = new Date().toISOString().split('T')[0];
    const branchName = selectedBranch?.name || 'unknown';
    
    if (reportType === 'overall_revenue') {
      const filename = `doanh_thu_tong_quan_${branchName}_${currentDate}_${timeFilter}.csv`;
      downloadCSV(overallReportData, filename);
    } else if (reportType === 'employee_revenue') {
      const exportData = employeeReportData.map(e => ({
        'Mã NV': e.employee_id || '',
        'Tên NV': e.employee_name || '',
        'Chức vụ': e.position || '',
        'Số ca DV': e.appointment_count || 0,
        'Số gói bán': e.package_sales_count || 0,
        'Doanh thu DV (VND)': e.total_revenue_from_services || 0,
        'Hoa hồng DV (VND)': e.total_commission_from_services || 0,
        'Hoa hồng gói (VND)': e.total_commission_from_sales || 0,
        'Tổng hoa hồng (VND)': e.total_commission_from_services + e.total_commission_from_sales,
      }));
      const filename = `doanh_thu_nhan_vien_${branchName}_${currentDate}_${timeFilter}.csv`;
      downloadCSV(exportData, filename);
    } else if (reportType === 'monthly_daily') {
      const filename = `doanh_thu_hang_ngay_${branchName}_${format(new Date(), 'MM_yyyy')}.csv`;
      downloadCSV(monthlyDailyReportData, filename);
    } else if (reportType === 'employee_daily') {
      const filename = `doanh_thu_nhan_vien_hang_ngay_${branchName}_${format(new Date(), 'MM_yyyy')}.csv`;
      downloadCSV(employeeDailyReportData, filename);
    } else if (reportType === 'package_sales') {
      const filename = `doanh_thu_ban_goi_${branchName}_${currentDate}_${timeFilter}.csv`;
      downloadCSV(packageSalesReportData, filename);
    }
  };

  const getCurrentReportData = () => {
    switch (reportType) {
      case 'overall_revenue': return overallReportData;
      case 'employee_revenue': return employeeReportData;
      case 'monthly_daily': return monthlyDailyReportData;
      case 'employee_daily': return employeeDailyReportData;
      case 'package_sales': return packageSalesReportData;
      default: return [];
    }
  };

  const currentReportData = getCurrentReportData();

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Báo cáo</h1>
            <p className="text-slate-600">
              Xem và xuất báo cáo chi tiết - {selectedBranch?.name || 'Chưa chọn chi nhánh'}
            </p>
          </div>
          <PermissionGuard module="reports" action="export">
              <Button onClick={handleExport} disabled={isLoading || currentReportData.length === 0} className="w-full md:w-auto">
                <Download className="w-4 h-4 mr-2" />
                Xuất file CSV
              </Button>
          </PermissionGuard>
        </div>

        {!selectedBranch ? (
          <div className="text-center py-12">
            <p className="text-slate-500">Vui lòng chọn chi nhánh để xem báo cáo</p>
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

            {/* Tabs for report type */}
            <div className="flex gap-1 mb-6 border-b border-slate-200 overflow-x-auto">
              <Button
                variant="ghost"
                onClick={() => setReportType("overall_revenue")}
                className={`rounded-b-none pb-2 transition-all duration-200 whitespace-nowrap ${reportType === 'overall_revenue' ? 'border-b-2 border-emerald-600 text-emerald-600 font-semibold' : 'text-slate-500'}`}
              >
                <BarChart2 className="w-4 h-4 mr-2" />
                Doanh thu tổng quan
              </Button>
              <Button
                variant="ghost"
                onClick={() => setReportType("employee_revenue")}
                className={`rounded-b-none pb-2 transition-all duration-200 whitespace-nowrap ${reportType === 'employee_revenue' ? 'border-b-2 border-emerald-600 text-emerald-600 font-semibold' : 'text-slate-500'}`}
              >
                <Users className="w-4 h-4 mr-2" />
                Doanh thu nhân viên
              </Button>
              <Button
                variant="ghost"
                onClick={() => setReportType("monthly_daily")}
                className={`rounded-b-none pb-2 transition-all duration-200 whitespace-nowrap ${reportType === 'monthly_daily' ? 'border-b-2 border-emerald-600 text-emerald-600 font-semibold' : 'text-slate-500'}`}
              >
                <Calendar className="w-4 h-4 mr-2" />
                Doanh thu hàng ngày
              </Button>
              <Button
                variant="ghost"
                onClick={() => setReportType("employee_daily")}
                className={`rounded-b-none pb-2 transition-all duration-200 whitespace-nowrap ${reportType === 'employee_daily' ? 'border-b-2 border-emerald-600 text-emerald-600 font-semibold' : 'text-slate-500'}`}
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Nhân viên hàng ngày
              </Button>
              <Button
                variant="ghost"
                onClick={() => setReportType("package_sales")}
                className={`rounded-b-none pb-2 transition-all duration-200 whitespace-nowrap ${reportType === 'package_sales' ? 'border-b-2 border-emerald-600 text-emerald-600 font-semibold' : 'text-slate-500'}`}
              >
                <Package className="w-4 h-4 mr-2" />
                Doanh thu bán gói
              </Button>
            </div>

            {reportType === 'overall_revenue' && (
              <>
                <Card className="mb-6">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                      <CardTitle className="flex items-center gap-2">
                        <BarChart2 className="w-5 h-5 text-emerald-600" />
                        Tổng quan doanh thu {getTimeFilterLabel()}
                      </CardTitle>
                      <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1">
                        <Button variant={viewType === 'bar' ? 'default' : 'ghost'} size="sm" onClick={() => setViewType('bar')} className="flex-1 sm:flex-auto">
                          <BarChart2 className="w-4 h-4 mr-2"/>
                          Cột
                        </Button>
                        <Button variant={viewType === 'line' ? 'default' : 'ghost'} size="sm" onClick={() => setViewType('line')} className="flex-1 sm:flex-auto">
                          <LineChart className="w-4 h-4 mr-2"/>
                          Đường
                        </Button>
                        <Button variant={viewType === 'table' ? 'default' : 'ghost'} size="sm" onClick={() => setViewType('table')} className="flex-1 sm:flex-auto">
                          <Table className="w-4 h-4 mr-2"/>
                          Bảng
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {viewType === 'bar' || viewType === 'line' ? (
                      <RevenueReportChart data={chartData} type={viewType} />
                    ) : (
                      <div className="overflow-x-auto max-h-[300px]">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50 sticky top-0">
                            <tr>
                              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày</th>
                              <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Doanh thu (VND)</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {chartData.map((item, index) => (
                              <tr key={index}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.date}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">{(item.revenue || 0).toLocaleString('vi-VN')}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Table className="w-5 h-5 text-blue-600" />
                      Chi tiết giao dịch doanh thu
                      {!isLoading && <span className="text-sm font-normal text-slate-500 ml-2">({overallReportData.length} giao dịch)</span>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <p>Đang tải dữ liệu...</p>
                    ) : overallReportData.length === 0 ? (
                      <p>Không có dữ liệu cho báo cáo này.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            {paginatedData.length > 0 && <tr>{Object.keys(paginatedData[0]).map(header => <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{header}</th>)}</tr>}
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {paginatedData.map((row, index) => (
                              <tr key={index}>
                                {Object.values(row).map((cell, cellIndex) => 
                                  <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                    {typeof cell === 'number' && Object.keys(row)[cellIndex].includes('VND') ? 
                                      (cell || 0).toLocaleString('vi-VN') : 
                                      (cell || '')
                                    }
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <div className="mt-4">
                  <Pagination
                    currentPage={currentPage}
                    totalItems={currentReportData.length}
                    itemsPerPage={itemsPerPage}
                    onPageChange={setCurrentPage}
                    onItemsPerPageChange={setItemsPerPage}
                    itemsPerPageOptions={[10, 20, 50, 100]}
                  />
                </div>
              </>
            )}

            {reportType === 'employee_revenue' && (
              <>
                <Card className="mb-6">
                   <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                      <CardTitle className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-600" />
                        Doanh thu theo nhân viên {getTimeFilterLabel()}
                      </CardTitle>
                      <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1">
                        <Button variant={employeeViewType === 'bar' ? 'default' : 'ghost'} size="sm" onClick={() => setEmployeeViewType('bar')} className="flex-1 sm:flex-auto">
                          <BarChart2 className="w-4 h-4 mr-2"/>
                          Cột
                        </Button>
                        <Button variant={employeeViewType === 'line' ? 'default' : 'ghost'} size="sm" onClick={() => setEmployeeViewType('line')} className="flex-1 sm:flex-auto">
                          <LineChart className="w-4 h-4 mr-2"/>
                          Đường
                        </Button>
                        <Button variant={employeeViewType === 'table' ? 'default' : 'ghost'} size="sm" onClick={() => setEmployeeViewType('table')} className="flex-1 sm:flex-auto">
                          <Table className="w-4 h-4 mr-2"/>
                          Bảng
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {employeeViewType === 'bar' || employeeViewType === 'line' ? (
                      <EmployeeRevenueChart 
                        data={employeeReportData} 
                        title=""
                        type={employeeViewType}
                      />
                    ) : (
                      <EmployeeRevenueReportTable
                        data={employeeReportData} // As per outline, pass full data. Pagination will be global.
                        isLoading={isLoading}
                      />
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            {reportType === 'monthly_daily' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-purple-600" />
                    Doanh thu hàng ngày tháng {format(new Date(), 'MM/yyyy')}
                    {!isLoading && <span className="text-sm font-normal text-slate-500 ml-2">({monthlyDailyReportData.length} ngày)</span>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <p>Đang tải dữ liệu...</p>
                  ) : monthlyDailyReportData.length === 0 ? (
                    <p>Không có dữ liệu cho báo cáo này.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày</th>
                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Thứ</th>
                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Doanh thu (VND)</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chi nhánh</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {paginatedData.map((row, index) => (
                            <tr key={index}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row['Ngày']}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">{row['Thứ']}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right font-semibold text-emerald-600">
                                {(row['Doanh thu (VND)'] || 0).toLocaleString('vi-VN')}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row['Chi nhánh']}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {reportType === 'employee_daily' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-orange-600" />
                    Doanh thu nhân viên hàng ngày tháng {format(new Date(), 'MM/yyyy')}
                    {!isLoading && <span className="text-sm font-normal text-slate-500 ml-2">({employeeDailyReportData.length} bản ghi)</span>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <p>Đang tải dữ liệu...</p>
                  ) : employeeDailyReportData.length === 0 ? (
                    <p>Không có dữ liệu cho báo cáo này.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nhân viên</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chức vụ</th>
                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Số ca DV</th>
                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Số gói bán</th>
                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Doanh thu DV (VND)</th>
                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Hoa hồng DV (VND)</th>
                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Hoa hồng gói (VND)</th>
                            <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Tổng HH (VND)</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {paginatedData.map((row, index) => (
                            <tr key={index}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{row['Ngày']}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row['Nhân viên']}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{row['Chức vụ']}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{row['Số ca DV']}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">{row['Số gói bán']}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                                {(row['Doanh thu DV (VND)'] || 0).toLocaleString('vi-VN')}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                                {(row['Hoa hồng DV (VND)'] || 0).toLocaleString('vi-VN')}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                                {(row['Hoa hồng gói (VND)'] || 0).toLocaleString('vi-VN')}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right font-semibold text-emerald-600">
                                {(row['Tổng hoa hồng (VND)'] || 0).toLocaleString('vi-VN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
            
            {reportType === 'package_sales' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="w-5 h-5 text-indigo-600" />
                    Chi tiết doanh thu bán gói {getTimeFilterLabel()}
                    {!isLoading && <span className="text-sm font-normal text-slate-500 ml-2">({packageSalesReportData.length} bản ghi)</span>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <p>Đang tải dữ liệu...</p>
                  ) : packageSalesReportData.length === 0 ? (
                    <p>Không có dữ liệu cho báo cáo này.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            {packageSalesReportData.length > 0 && Object.keys(packageSalesReportData[0]).map(header => <th key={header} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{header}</th>)}
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {paginatedData.map((row, index) => (
                            <tr key={index}>
                              {Object.entries(row).map(([key, cell]) => 
                                <td key={key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {typeof cell === 'number' && (key.includes('VND') || key.includes('Tiền')) ? (cell || 0).toLocaleString('vi-VN') : (cell || '')}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {(reportType !== 'employee_revenue' || employeeViewType === 'table' || reportType === 'package_sales') && (
              <div className="mt-4">
                <Pagination
                  currentPage={currentPage}
                  totalItems={currentReportData.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={setItemsPerPage}
                  itemsPerPageOptions={[10, 20, 50, 100]}
                />
              </div>
            )}
          </>
        )}
        
        <p className="text-xs text-slate-500 mt-4">
          Lưu ý: Báo cáo bao gồm tất cả doanh thu từ thanh toán dịch vụ và mua gói. 
          File CSV có thể được mở và xử lý bằng Excel.
        </p>
      </div>
    </div>
  );
}

