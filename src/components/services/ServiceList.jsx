
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Briefcase, Edit, Trash2, Clock, DollarSign } from "lucide-react";
import { PermissionGuard } from "../auth/PermissionGuard";

export default function ServiceList({ services, onEdit, onDelete, isLoading }) {
  const getCategoryColor = (category) => {
    const colors = {
      facial: 'bg-pink-100 text-pink-800',
      massage: 'bg-blue-100 text-blue-800',
      body_treatment: 'bg-purple-100 text-purple-800',
      medical: 'bg-red-100 text-red-800',
      consultation: 'bg-green-100 text-green-800',
      other: 'bg-slate-100 text-slate-800'
    };
    return colors[category] || colors.other;
  };

  const getCategoryName = (category) => {
    const names = {
      facial: 'Chăm sóc da',
      massage: 'Massage',
      body_treatment: 'Chăm sóc cơ thể',
      medical: 'Y tế',
      consultation: 'Tư vấn',
      other: 'Khác'
    };
    return names[category] || 'Khác';
  };

  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-emerald-600" />
            Danh sách dịch vụ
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
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <Briefcase className="w-5 h-5 text-emerald-600" />
          Danh sách dịch vụ
          <Badge variant="secondary" className="ml-2">
            {services.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {services.length === 0 ? (
          <div className="text-center py-8">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Chưa có dịch vụ nào</p>
            <p className="text-sm text-slate-400 mt-1">Thêm dịch vụ đầu tiên để bắt đầu</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service) => (
              <div
                key={service.id}
                className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-slate-900">{service.name}</h3>
                  <Badge className={getCategoryColor(service.category)}>
                    {getCategoryName(service.category)}
                  </Badge>
                </div>
                
                {service.description && (
                  <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                    {service.description}
                  </p>
                )}

                <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                  <div className="flex items-center gap-1">
                    <DollarSign className="w-3 h-3" />
                    <span className="font-medium text-emerald-600">{Number(service.price || 0).toLocaleString('vi-VN')}đ</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{service.duration} phút</span>
                  </div>
                </div>

                {/* Permissions controlled buttons */}
                <div className="flex items-center gap-2"> {/* Class 'items-center' added here */}
                  <PermissionGuard module="services" action="update">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit(service)}
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      Sửa
                    </Button>
                  </PermissionGuard>
                  <PermissionGuard module="services" action="delete">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onDelete(service.id)}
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
