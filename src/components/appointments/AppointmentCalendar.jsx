
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, User, Clock, X, MapPin, ArrowRight } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isValid } from "date-fns";
import { formatTime, formatDateTime } from "../utils/timeFormat";

export default function AppointmentCalendar({ appointments, onEditAppointment, isLoading }) {
  const [selectedAppointment, setSelectedAppointment] = React.useState(null);
  const currentDate = new Date();
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Helper function to safely format date
  const safeFormatDate = (dateValue, formatString = 'dd/MM/yyyy') => {
    if (!dateValue) return '';
    try {
      const date = new Date(dateValue);
      if (isValid(date)) {
        return format(date, formatString);
      }
      return '';
    } catch (error) {
      console.warn('Error formatting date in calendar:', dateValue, error);
      return '';
    }
  };

  const safeFormatTime = (timeString) => {
    return formatTime(timeString);
  };

  const getStatusColor = (status) => {
    const colors = {
      scheduled: 'bg-blue-100 text-blue-800',
      confirmed: 'bg-emerald-100 text-emerald-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-slate-100 text-slate-800';
  };

  const getStatusName = (status) => {
    const names = {
      scheduled: 'Đã lên lịch',
      confirmed: 'Đã xác nhận',
      in_progress: 'Đang thực hiện',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
      no_show: 'Không đến'
    };
    return names[status] || status;
  };

  const getAppointmentsForDay = (day) => {
    return appointments.filter(appointment => {
      if (!appointment.appointment_date) return false;
      try {
        return isSameDay(new Date(appointment.appointment_date), day);
      } catch (error) {
        console.warn('Error comparing dates:', appointment.appointment_date, error);
        return false;
      }
    });
  };

  const handleAppointmentClick = (appointment, e) => {
    e.stopPropagation();
    setSelectedAppointment(appointment);
  };

  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" />
            Lịch hẹn - {safeFormatDate(currentDate, 'MMMM yyyy')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array(35).fill(0).map((_, i) => (
              <div key={i} className="aspect-square">
                <Skeleton className="w-full h-full rounded-lg" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-900">
            <Calendar className="w-5 h-5 text-emerald-600" />
            <span className="hidden sm:inline">Lịch hẹn - {safeFormatDate(currentDate, 'MMMM yyyy')}</span>
            <span className="sm:hidden">Lịch hẹn</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-2 sm:p-6">
          {/* Days of week header */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 sm:mb-4">
            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((day) => (
              <div key={day} className="text-center font-medium text-slate-600 py-1 sm:py-2 text-xs sm:text-sm">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 auto-rows-fr">
            {daysInMonth.map((day) => {
              const dayAppointments = getAppointmentsForDay(day);
              const isCurrentDay = isToday(day);

              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[60px] sm:min-h-[120px] p-1 sm:p-2 border rounded-lg ${
                    isCurrentDay ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'
                  } hover:shadow-md transition-shadow`}
                >
                  <div className={`text-xs sm:text-sm font-medium mb-1 sm:mb-2 ${
                    isCurrentDay ? 'text-emerald-800' : 'text-slate-700'
                  }`}>
                    {safeFormatDate(day, 'd')}
                  </div>
                  
                  <div className="space-y-0.5 sm:space-y-1">
                    {dayAppointments.slice(0, 2).map((appointment) => (
                      <div
                        key={appointment.id}
                        onClick={(e) => handleAppointmentClick(appointment, e)}
                        className="text-xs p-1 rounded cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <Badge className={`text-xs w-full justify-start ${getStatusColor(appointment.status)} mb-0.5 sm:mb-1`}>
                          <span className="truncate">{appointment.start_time || 'No time'}</span>
                        </Badge>
                        <div className="text-slate-700 truncate font-medium text-xs">
                          {appointment.customer_name || 'No customer'}
                        </div>
                        <div className="text-slate-500 truncate text-xs hidden sm:block">
                          {appointment.service_name || 'No service'}
                        </div>
                      </div>
                    ))}
                    
                    {dayAppointments.length > 2 && (
                      <div className="text-xs text-slate-500 text-center">
                        +{dayAppointments.length - 2}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Appointment Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-900">Chi tiết lịch hẹn</h3>
                <Button variant="ghost" size="icon" onClick={() => setSelectedAppointment(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">Khách hàng</label>
                  <p className="text-slate-900 font-medium">{selectedAppointment.customer_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Dịch vụ</label>
                  <p className="text-slate-900 font-medium">{selectedAppointment.service_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Ngày hẹn</label>
                  <p className="text-slate-900">{safeFormatDate(selectedAppointment.appointment_date)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Thời gian</label>
                  <p className="text-slate-900">
                    {selectedAppointment.status === 'completed' && selectedAppointment.actual_start_time && selectedAppointment.actual_end_time ? (
                      <span>{formatTime(selectedAppointment.actual_start_time)} - {formatTime(selectedAppointment.actual_end_time)}</span>
                    ) : (
                      <span>{safeFormatTime(selectedAppointment.start_time)} - {safeFormatTime(selectedAppointment.end_time)}</span>
                    )}
                  </p>
                </div>
                {selectedAppointment.employee_name && (
                  <div>
                    <label className="text-sm font-medium text-slate-600">Nhân viên thực hiện</label>
                    <p className="text-slate-900">{selectedAppointment.employee_name}</p>
                  </div>
                )}
                {selectedAppointment.room_name && (
                  <div>
                    <label className="text-sm font-medium text-slate-600">Phòng thực hiện</label>
                    <p className="text-slate-900">{selectedAppointment.room_name}</p>
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-slate-600">Trạng thái</label>
                  <Badge className={getStatusColor(selectedAppointment.status)}>
                    {getStatusName(selectedAppointment.status)}
                  </Badge>
                </div>
                {selectedAppointment.price > 0 && (
                  <div>
                    <label className="text-sm font-medium text-slate-600">Giá</label>
                    <p className="text-emerald-600 font-medium">
                      {Number(selectedAppointment.price).toLocaleString('vi-VN')}đ
                    </p>
                  </div>
                )}
              </div>
              {selectedAppointment.notes && (
                <div>
                  <label className="text-sm font-medium text-slate-600">Ghi chú</label>
                  <p className="text-slate-900 bg-slate-50 p-3 rounded-lg">{selectedAppointment.notes}</p>
                </div>
              )}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                {selectedAppointment.status !== 'completed' && (
                  <Button onClick={() => {
                    setSelectedAppointment(null);
                    onEditAppointment(selectedAppointment);
                  }}>
                    Chỉnh sửa
                  </Button>
                )}
                <Button variant="outline" onClick={() => setSelectedAppointment(null)}>
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
