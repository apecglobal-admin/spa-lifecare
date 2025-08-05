
import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Edit, 
  UserCheck, 
  Phone, 
  Mail, 
  Clock,
  Calendar,
  Percent,
  TrendingUp, // Added
  Package // Added
} from "lucide-react";
import { PermissionGuard } from "../auth/PermissionGuard";
import { formatTime } from "../utils/timeFormat";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Appointment } from '@/api/entities';
import { CustomerPackage } from '@/api/entities'; // Added
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeProfileModal({ employee, isOpen, onClose, onEdit }) {
  const [stats, setStats] = useState({
    weeklyAppointments: 0,
    monthlyRevenue: 0,
    monthlyCommission: 0,
    monthlyCommissionFromServices: 0, // Added based on outline
    monthlyCommissionFromSales: 0,
  });
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  useEffect(() => {
    if (isOpen && employee) {
      const calculateStats = async () => {
        setIsLoadingStats(true);
        try {
          const [allAppointments, allCustomerPackages] = await Promise.all([
            Appointment.list(),
            CustomerPackage.list(),
          ]);

          const now = new Date();
          const weekStart = startOfWeek(now, { weekStartsOn: 1 });
          const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
          const monthStart = startOfMonth(now);
          const monthEnd = endOfMonth(now);

          let weeklyAppointments = 0;
          let monthlyRevenue = 0;
          let monthlyCommissionFromServices = 0; // Explicitly declared
          let monthlyCommissionFromSales = 0;

          // 1. Stats from services
          allAppointments.forEach(apt => {
            if (apt.services_performed && Array.isArray(apt.services_performed)) {
              apt.services_performed.forEach(service => {
                if (service.employee_id === employee.id && service.status === 'completed') {
                  const aptDate = new Date(apt.appointment_date);
                  // Count appointments for the current week
                  if (isWithinInterval(aptDate, { start: weekStart, end: weekEnd })) {
                    weeklyAppointments++;
                  }
                  // Calculate revenue and commission from services for the current month
                  if (isWithinInterval(aptDate, { start: monthStart, end: monthEnd })) {
                    monthlyRevenue += service.final_price || 0;
                    monthlyCommissionFromServices += service.commission_amount || 0;
                  }
                }
              });
            }
          });
          
          // 2. Stats from package sales
          allCustomerPackages.forEach(pkg => {
            // Check if this employee sold the package and if the purchase date is within the current month
            if (pkg.sales_employee_id === employee.id && pkg.purchase_date && isWithinInterval(new Date(pkg.purchase_date), { start: monthStart, end: monthEnd })) {
               monthlyCommissionFromSales += pkg.sales_commission_amount || 0;
            }
          });
          
          setStats({ 
            weeklyAppointments, 
            monthlyRevenue, 
            monthlyCommission: monthlyCommissionFromServices + monthlyCommissionFromSales, // Total commission
            monthlyCommissionFromServices, // Added to state
            monthlyCommissionFromSales,
          });
        } catch (error) {
          console.error("Lỗi tải thống kê nhân viên:", error);
          setStats({ weeklyAppointments: 0, monthlyRevenue: 0, monthlyCommission: 0, monthlyCommissionFromServices: 0, monthlyCommissionFromSales: 0 }); // Updated error state
        } finally {
          setIsLoadingStats(false);
        }
      };
      calculateStats();
    }
  }, [isOpen, employee]);

  if (!employee) return null;

  const daysOfWeek = {
    monday: 'Thứ 2',
    tuesday: 'Thứ 3',
    wednesday: 'Thứ 4',
    thursday: 'Thứ 5',
    friday: 'Thứ 6',
    saturday: 'Thứ 7',
    sunday: 'Chủ nhật'
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-4 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-3 text-xl">
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <span className="text-emerald-700 font-bold text-xl">{employee.name?.charAt(0)}</span>
              </div>
              <div>
                <span className="text-slate-900">{employee.name}</span>
                <p className="text-sm text-slate-600 font-normal">{employee.position}</p>
              </div>
            </DialogTitle>
            <PermissionGuard module="employees" action="update">
              <Button variant="outline" onClick={onEdit}>
                <Edit className="w-4 h-4 mr-2" />
                Sửa thông tin
              </Button>
            </PermissionGuard>
          </div>
        </DialogHeader>
        
        <ScrollArea className="max-h-[70vh] p-6">
          {/* Employee Basic Info */}
          <div className="bg-slate-50 p-4 rounded-lg mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                  <UserCheck className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{employee.name}</h3>
                  <p className="text-slate-600">{employee.position}</p>
                </div>
              </div>
              <Badge className={employee.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'}>
                {employee.is_active ? 'Đang làm việc' : 'Nghỉ việc'}
              </Badge>
            </div>

            <div className="grid md:grid-cols-2 gap-4 text-sm">
              {employee.phone && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4" />
                  <span>{employee.phone}</span>
                </div>
              )}
              {employee.email && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-4 h-4" />
                  <span>{employee.email}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-slate-600">
                <Percent className="w-4 h-4" />
                <span>Hoa hồng DV: {employee.commission_rate || 0}%</span>
              </div>
            </div>
          </div>

          {/* Specialties */}
          {employee.specialties && employee.specialties.length > 0 && (
            <div className="mb-6">
              <h4 className="font-semibold text-slate-900 mb-3">Chuyên môn</h4>
              <div className="flex flex-wrap gap-2">
                {employee.specialties.map((specialty, index) => (
                  <Badge key={index} variant="outline" className="bg-emerald-50 text-emerald-700">
                    {specialty}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Work Schedule */}
          {employee.work_schedule && (
            <div className="mb-6">
              <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                Lịch làm việc
              </h4>
              <div className="space-y-2">
                {Object.entries(employee.work_schedule).map(([day, schedule]) => (
                  <div key={day} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                    <span className="font-medium text-slate-700">{daysOfWeek[day]}</span>
                    <span className="text-slate-600">
                      {schedule?.start && schedule?.end 
                        ? `${formatTime(schedule.start)} - ${formatTime(schedule.end)}`
                        : 'Nghỉ'
                      }
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Statistics */}
          <div>
            <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Thống kê tháng này
            </h4>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4"> {/* Changed to lg:grid-cols-4 */}
              {isLoadingStats ? (
                  Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
              ) : (
                  <>
                      <div className="p-4 bg-blue-50 rounded-lg text-center flex flex-col justify-center">
                          <p className="text-3xl font-bold text-blue-600">{stats.weeklyAppointments}</p>
                          <p className="text-sm text-blue-700 mt-1">Lịch hẹn tuần này</p>
                      </div>
                      <div className="p-4 bg-emerald-50 rounded-lg text-center flex flex-col justify-center">
                          <p className="text-2xl font-bold text-emerald-600">{(stats.monthlyRevenue || 0).toLocaleString('vi-VN')}đ</p>
                          <p className="text-sm text-emerald-700 mt-1">Doanh thu từ DV</p>
                      </div>
                      <div className="p-4 bg-purple-50 rounded-lg text-center flex flex-col justify-center">
                          <p className="text-2xl font-bold text-purple-600">{(stats.monthlyCommissionFromSales || 0).toLocaleString('vi-VN')}đ</p>
                          <p className="text-sm text-purple-700 mt-1">Hoa hồng bán gói</p>
                      </div>
                      <div className="p-4 bg-orange-50 rounded-lg text-center flex flex-col justify-center">
                          <p className="text-2xl font-bold text-orange-600">{(stats.monthlyCommission || 0).toLocaleString('vi-VN')}đ</p>
                          <p className="text-sm text-orange-700 mt-1">Tổng hoa hồng</p>
                      </div>
                  </>
              )}
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
