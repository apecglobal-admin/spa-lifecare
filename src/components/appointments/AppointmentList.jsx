
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Edit, Trash2, Clock, User, MapPin, Check, LogOut, ArrowRight, X, Plus } from "lucide-react";
import { format, parseISO, isValid } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PermissionGuard } from "../auth/PermissionGuard";
import { formatTime, formatDateTime } from "../utils/timeFormat";

export default function AppointmentList({ appointments, onEditAppointment, onDeleteAppointment, onStatusChange, onCheckIn, onAddService, isLoading }) {
  // Helper function to safely format time using new utility
  const safeFormatTime = (timeString) => {
    return formatTime(timeString);
  };

  // Helper function to safely format date
  const safeFormatDate = (dateString, formatString = 'dd/MM/yyyy') => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      if (isValid(date)) {
        return format(date, formatString);
      }
      return dateString;
    } catch (error) {
      console.warn('Error formatting date:', dateString, error);
      return dateString || '';
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      scheduled: 'bg-blue-100 text-blue-800',
      confirmed: 'bg-emerald-100 text-emerald-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      no_show: 'bg-slate-100 text-slate-800'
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

  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const handleCheckout = (appointmentId) => {
    setShowCheckoutConfirm(appointmentId);
  };

  const confirmCheckout = async () => {
    if (showCheckoutConfirm) {
      await onStatusChange(showCheckoutConfirm, 'completed');
      setShowCheckoutConfirm(null);
    }
  };

  const handleViewDetails = (appointment) => {
    setSelectedAppointment(appointment);
  };

  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" />
            Danh sách lịch hẹn
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="p-4 border border-slate-100 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </div>
          ))}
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
            Danh sách lịch hẹn
            <Badge variant="secondary" className="ml-2">
              {appointments.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {appointments.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">Không có lịch hẹn nào trong khoảng thời gian này.</p>
              <p className="text-sm text-slate-400 mt-1">Hãy thử thay đổi bộ lọc ngày tháng.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((appointment) => {
                const firstService = appointment.services_performed?.[0];
                const otherServicesCount = (appointment.services_performed?.length || 0) - 1;

                return (
                <div
                  key={appointment.id}
                  className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-all cursor-pointer"
                  onClick={() => handleViewDetails(appointment)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                        <User className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-slate-900">{appointment.customer_name}</h3>
                        <p className="text-sm text-slate-600">
                           {firstService?.service_name || 'Chưa có dịch vụ'}
                           {otherServicesCount > 0 && <span className="ml-2 font-semibold text-emerald-700">+{otherServicesCount} DV khác</span>}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-sm text-slate-600 mb-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span className="font-medium">{safeFormatDate(appointment.appointment_date)}</span>
                    </div>
                  </div>
                  
                  {appointment.total_price > 0 && (
                    <p className="text-sm font-medium text-emerald-600 mb-3">
                      Tổng cộng: {Number(appointment.total_price).toLocaleString('vi-VN')}đ
                    </p>
                  )}

                  <div className="flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-2 flex-wrap">
                      {['scheduled', 'confirmed'].includes(appointment.status) && (
                        <>
                          <PermissionGuard module="appointments" action="checkin">
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => onCheckIn(appointment)}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Check-in
                            </Button>
                          </PermissionGuard>
                          <PermissionGuard module="appointments" action="change_status">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => onStatusChange(appointment.id, 'cancelled')}
                            >
                              Hủy lịch
                            </Button>
                          </PermissionGuard>
                        </>
                      )}
                      {appointment.status === 'in_progress' && (
                        <>
                          <PermissionGuard module="appointments" action="create">
                            <Button
                              size="sm"
                              variant="outline"
                              className="bg-blue-50 text-blue-600 hover:bg-blue-100"
                              onClick={() => onAddService(appointment)}
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Đặt thêm
                            </Button>
                          </PermissionGuard>
                          <PermissionGuard module="appointments" action="checkin">
                            <Button
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700"
                              onClick={() => handleCheckout(appointment.id)}
                            >
                              <LogOut className="w-4 h-4 mr-1" />
                              Check-out
                            </Button>
                          </PermissionGuard>
                        </>
                      )}
                      {appointment.status !== 'completed' && (
                        <PermissionGuard module="appointments" action="update">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onEditAppointment(appointment)}
                            className="flex-shrink-0"
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Sửa
                          </Button>
                        </PermissionGuard>
                      )}
                      {!['in_progress', 'completed'].includes(appointment.status) && (
                        <PermissionGuard module="appointments" action="delete">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onDeleteAppointment(appointment.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 flex-shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </PermissionGuard>
                      )}
                    </div>
                    <PermissionGuard module="appointments" action="change_status">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Badge className={`cursor-pointer ${getStatusColor(appointment.status)}`}>
                            {getStatusName(appointment.status)}
                          </Badge>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => onStatusChange(appointment.id, 'scheduled')}>
                            Đã lên lịch
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onStatusChange(appointment.id, 'confirmed')}>
                            Đã xác nhận
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onStatusChange(appointment.id, 'in_progress')}>
                            Đang thực hiện
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleCheckout(appointment.id)}>
                            Hoàn thành
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onStatusChange(appointment.id, 'cancelled')}>
                            Đã hủy
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </PermissionGuard>
                  </div>
                </div>
              )})}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appointment Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-xl font-semibold text-slate-900">Chi tiết lịch hẹn</h3>
                    <p className="text-slate-600">{selectedAppointment.customer_name} - {safeFormatDate(selectedAppointment.appointment_date)}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setSelectedAppointment(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="p-6 space-y-6">
                {/* Services List */}
                <div className="space-y-4">
                    <h4 className="font-semibold text-slate-800">Các dịch vụ đã thực hiện</h4>
                    {selectedAppointment.services_performed?.map((service, index) => (
                        <Card key={index} className="p-4 bg-slate-50">
                            <div className="flex flex-col md:flex-row gap-4">
                                <div className="flex-1">
                                    <div className="font-bold text-lg text-emerald-700">{service.service_name}</div>
                                    <div className="text-sm text-slate-600 mt-2 space-y-1">
                                        <div className="flex items-center gap-2"><User className="w-4 h-4"/>Nhân viên: <span className="font-medium">{service.employee_name || 'Chưa có'}</span></div>
                                        <div className="flex items-center gap-2"><MapPin className="w-4 h-4"/>Phòng: <span className="font-medium">{service.room_name || 'Chưa có'}</span></div>
                                        <div className="flex items-center gap-2"><Clock className="w-4 h-4"/>Thời gian: 
                                            <span className="font-medium">
                                                {service.start_time ? safeFormatTime(service.start_time) : '...'} - {service.end_time ? safeFormatTime(service.end_time) : '...'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="w-full md:w-48 text-left md:text-right">
                                    <div className="font-semibold text-xl text-emerald-800">{Number(service.final_price).toLocaleString('vi-VN')}đ</div>
                                    {service.discount_percentage > 0 && <div className="text-xs text-slate-500 line-through">Giá gốc: {Number(service.price).toLocaleString('vi-VN')}đ</div>}
                                    {service.is_from_package && <Badge className="bg-purple-100 text-purple-800 mt-1">Từ gói</Badge>}
                                    <div className="mt-1"><Badge className={`${getStatusColor(service.status)}`}>{getStatusName(service.status)}</Badge></div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
              
              {/* Overall Info */}
              <div className="p-4 border-t border-slate-200">
                <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-slate-800">Tổng cộng</span>
                    <span className="text-2xl font-bold text-red-600">{Number(selectedAppointment.total_price).toLocaleString('vi-VN')}đ</span>
                </div>
              </div>

              {/* Action buttons in detail modal */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 sticky bottom-0 bg-white/80 backdrop-blur-sm py-4 px-6">
                {selectedAppointment.status === 'in_progress' && (
                  <PermissionGuard module="appointments" action="create">
                    <Button
                      className="bg-blue-600 hover:bg-blue-700"
                      onClick={() => {
                        setSelectedAppointment(null);
                        onAddService(selectedAppointment);
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Đặt thêm dịch vụ
                    </Button>
                  </PermissionGuard>
                )}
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

      {/* Checkout Confirmation Modal */}
      {showCheckoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md bg-white">
            <CardHeader>
              <CardTitle className="text-center">Xác nhận hoàn thành</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <p className="mb-6">Bạn xác nhận khách hàng đã sử dụng xong dịch vụ?</p>
              <div className="flex justify-center gap-3">
                <Button
                  variant="outline"
                  onClick={() => setShowCheckoutConfirm(null)}
                >
                  Hủy
                </Button>
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700"
                  onClick={confirmCheckout}
                >
                  Xác nhận
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
