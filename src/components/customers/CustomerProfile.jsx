
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  X,
  Edit,
  Phone,
  Mail,
  MapPin,
  Calendar as CalendarIcon,
  Star,
  FileText,
  Package,
  User
} from "lucide-react";
import { PermissionGuard } from '../auth/PermissionGuard';
import { format } from 'date-fns';

export default function CustomerProfile({ customer, onClose, onEdit }) {

  const getPackageStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-100 text-emerald-800';
      case 'expired':
        return 'bg-red-100 text-red-800';
      case 'used_up':
        return 'bg-slate-100 text-slate-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  const getPackageStatusName = (status) => {
    switch (status) {
      case 'active':
        return 'Đang hoạt động';
      case 'expired':
        return 'Đã hết hạn';
      case 'used_up':
        return 'Đã dùng hết';
      case 'pending':
        return 'Chờ kích hoạt';
      default:
        return status.replace(/_/g, ' ');
    }
  };

  const getAppointmentStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'confirmed':
        return 'bg-emerald-100 text-emerald-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'no_show':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  const getAppointmentStatusName = (status) => {
    switch (status) {
      case 'scheduled':
        return 'Đã đặt lịch';
      case 'confirmed':
        return 'Đã xác nhận';
      case 'completed':
        return 'Đã hoàn thành';
      case 'cancelled':
        return 'Đã hủy';
      case 'no_show':
        return 'Vắng mặt';
      default:
        return status.replace(/_/g, ' ');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="border-b border-slate-100 p-6 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <User className="w-6 h-6 text-emerald-700" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{customer.name}</h2>
                <p className="text-slate-600">Hồ sơ chi tiết khách hàng</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <PermissionGuard module="customers" action="update">
                <Button variant="outline" onClick={onEdit}>
                  <Edit className="w-4 h-4 mr-2" />
                  Sửa thông tin
                </Button>
              </PermissionGuard>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Personal Info */}
            <div className="space-y-4">
              <h4 className="font-semibold text-slate-800">Thông tin cá nhân</h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-700">{customer.phone}</span>
                </div>
                {customer.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="text-slate-700">{customer.email}</span>
                  </div>
                )}
                {customer.date_of_birth && (
                  <div className="flex items-center gap-3">
                    <CalendarIcon className="w-4 h-4 text-slate-400" />
                    <span className="text-slate-700">{format(new Date(customer.date_of_birth), 'dd/MM/yyyy')}</span>
                  </div>
                )}
                {customer.address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-slate-400 mt-1" />
                    <span className="text-slate-700">{customer.address}</span>
                  </div>
                )}
                {customer.category && (
                  <div className="flex items-center gap-3">
                    <Star className="w-4 h-4 text-slate-400" />
                    <span className="text-slate-700 capitalize">
                       <Badge style={{ backgroundColor: customer.category.color, color: '#1e293b' }}>
                        {customer.category.name}
                      </Badge>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-4">
              <h4 className="font-semibold text-slate-800">Ghi chú</h4>
              <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg min-h-[100px]">
                {customer.notes || "Không có ghi chú nào."}
              </div>
            </div>
          </div>

          {/* Packages */}
          <div className="mb-8">
            <h4 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-purple-600" />
              Gói dịch vụ đã mua ({customer.packages?.length || 0})
            </h4>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {customer.packages && customer.packages.length > 0 ? (
                customer.packages.map(pkg => (
                  <div key={pkg.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-slate-800">{pkg.package_name}</p>
                        <p className="text-sm text-slate-500">
                          Mua ngày: {format(new Date(pkg.purchase_date), 'dd/MM/yyyy')}
                        </p>
                      </div>
                      <Badge className={getPackageStatusColor(pkg.status)}>
                        {getPackageStatusName(pkg.status)}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">Khách hàng chưa mua gói nào.</p>
              )}
            </div>
          </div>

          {/* Appointments */}
          <div>
            <h4 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Lịch sử lịch hẹn ({customer.appointments?.length || 0})
            </h4>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {customer.appointments && customer.appointments.length > 0 ? (
                customer.appointments.slice(0, 10).map(apt => (
                  <div key={apt.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-slate-800">{apt.service_name}</p>
                        <p className="text-sm text-slate-500">
                          Ngày: {format(new Date(apt.appointment_date), 'dd/MM/yyyy')}
                        </p>
                      </div>
                      <Badge className={getAppointmentStatusColor(apt.status)}>
                        {getAppointmentStatusName(apt.status)}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">Khách hàng chưa có lịch hẹn nào.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
