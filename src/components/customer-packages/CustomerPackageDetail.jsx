
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Edit, Package, User, Calendar, Play, History, Phone, Mail, MapPin } from "lucide-react";
import { format } from "date-fns";
import { PermissionGuard } from "../auth/PermissionGuard"; // Updated import path and named import

const getStatusColor = (status) => {
  const colors = {
    active: 'bg-emerald-100 text-emerald-800',
    completed: 'bg-blue-100 text-blue-800',
    expired: 'bg-red-100 text-red-800'
  };
  return colors[status] || 'bg-slate-100 text-slate-800';
};

const getStatusName = (status) => {
  const names = {
    active: 'Đang sử dụng',
    completed: 'Đã hoàn thành',
    expired: 'Hết hạn'
  };
  return names[status] || status;
};

export default function CustomerPackageDetail({ customer, onClose, onEditPackage, onUseService }) {
  if (!customer) return null;

  return (
    <Card className="bg-white border-0 shadow-sm sticky top-6">
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-slate-900">
            <User className="w-5 h-5 text-emerald-600" />
            {customer.name}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-6 max-h-[70vh] overflow-y-auto">
        {/* Thông tin khách hàng */}
        <div className="bg-slate-50 p-4 rounded-lg mb-6">
          <h4 className="font-medium text-slate-900 mb-3">Thông tin khách hàng</h4>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-slate-600">
              <Phone className="w-4 h-4" />
              <span>{customer.phone}</span>
            </div>
            {customer.email && (
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="w-4 h-4" />
                <span>{customer.email}</span>
              </div>
            )}
            {customer.address && (
              <div className="flex items-center gap-2 text-slate-600">
                <MapPin className="w-4 h-4" />
                <span>{customer.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* Danh sách gói đã mua */}
        <div>
          <h4 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-600" />
            Gói dịch vụ đã mua ({customer.packages?.length || 0})
          </h4>
          
          {!customer.packages || customer.packages.length === 0 ? (
            <div className="text-center py-8">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">Khách hàng chưa mua gói nào</p>
            </div>
          ) : (
            <div className="space-y-4">
              {customer.packages.map((pkg) => (
                <Card key={pkg.id} className="border-slate-200">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{pkg.package_name}</CardTitle>
                        <p className="text-sm text-slate-500">
                          Mua ngày: {format(new Date(pkg.purchase_date), 'dd/MM/yyyy')}
                          {pkg.expiry_date && ` - Hết hạn: ${format(new Date(pkg.expiry_date), 'dd/MM/yyyy')}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(pkg.status)}>
                          {getStatusName(pkg.status)}
                        </Badge>
                        <PermissionGuard module="customer_packages" action="update">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onEditPackage(pkg)}
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Sửa
                          </Button>
                        </PermissionGuard>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      <div className="text-sm">
                        <span className="font-medium text-emerald-600">
                          {pkg.total_price?.toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                      
                      <div className="space-y-2">
                        <h5 className="font-medium text-slate-800">Dịch vụ trong gói:</h5>
                        {pkg.services_remaining?.map((service, index) => (
                          <div key={index} className="flex justify-between items-center p-2 bg-slate-50 rounded">
                            <span className="text-sm">{service.service_name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-500">
                                Còn {service.remaining_quantity}/{service.total_quantity}
                              </span>
                              
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Usage History */}
                      {pkg.usage_history && pkg.usage_history.length > 0 && (
                        <div className="space-y-2">
                          <h5 className="font-medium text-slate-800">Lịch sử sử dụng:</h5>
                          <div className="max-h-32 overflow-y-auto space-y-1">
                            {pkg.usage_history.map((usage, index) => (
                              <div key={index} className="text-xs text-slate-600 p-2 bg-blue-50 rounded">
                                <div className="flex justify-between">
                                  <span>{usage.service_name}</span>
                                  <span>{format(new Date(usage.used_date), 'dd/MM/yyyy')}</span>
                                </div>
                                {usage.employee_name && (
                                  <div className="text-slate-500">Nhân viên: {usage.employee_name}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
