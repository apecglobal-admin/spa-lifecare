
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Edit, Trash2, DollarSign, Calendar } from "lucide-react";
import { PermissionGuard } from "../auth/PermissionGuard";

export default function PackageList({ packages, onEdit, onDelete, isLoading }) {
  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-600" />
            Danh sách gói dịch vụ
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="p-4 border border-slate-100 rounded-lg">
              <Skeleton className="h-6 w-48 mb-3" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <Package className="w-5 h-5 text-emerald-600" />
          Danh sách gói dịch vụ
          <Badge variant="secondary" className="ml-2">
            {packages.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {packages.length === 0 ? (
          <div className="text-center py-8">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Chưa có gói dịch vụ nào</p>
            <p className="text-sm text-slate-400 mt-1">Tạo gói dịch vụ đầu tiên</p>
          </div>
        ) : (
          <div className="space-y-4">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-lg">{pkg.name}</h3>
                    {pkg.description && (
                      <p className="text-sm text-slate-600 mt-1">{pkg.description}</p>
                    )}
                  </div>
                  <Badge className={pkg.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'}>
                    {pkg.is_active ? 'Hoạt động' : 'Ngưng'}
                  </Badge>
                </div>

                <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                  <div className="flex items-center gap-1">
                    <DollarSign className="w-3 h-3" />
                    <span className="font-medium text-emerald-600">{Number(pkg.price || 0).toLocaleString('vi-VN')}đ</span>
                  </div>
                  {pkg.validity_days && (
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>Có hiệu lực {pkg.validity_days} ngày</span>
                    </div>
                  )}
                </div>

                {pkg.services && pkg.services.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-slate-700 mb-2">Dịch vụ bao gồm:</p>
                    <div className="space-y-1">
                      {pkg.services.map((service, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-slate-600">{service.service_name}</span>
                          <span className="font-medium">x{service.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <PermissionGuard module="services" action="update">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit(pkg)}
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      Sửa
                    </Button>
                  </PermissionGuard>
                  <PermissionGuard module="services" action="delete">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onDelete(pkg.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </PermissionGuard>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
