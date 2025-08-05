import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserCheck, Phone, Mail, Edit, Eye, Trash2 } from "lucide-react";
import { PermissionGuard } from "../auth/PermissionGuard";

export default function EmployeeList({ employees, onEditEmployee, onViewEmployee, onDeleteEmployee, isLoading }) {
  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-600" />
            Danh sách nhân viên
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
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-36" />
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
          <UserCheck className="w-5 h-5 text-emerald-600" />
          Danh sách nhân viên
          <Badge variant="secondary" className="ml-2">
            {employees.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {employees.length === 0 ? (
          <div className="text-center py-8">
            <UserCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Chưa có nhân viên nào</p>
            <p className="text-sm text-slate-400 mt-1">Thêm nhân viên đầu tiên để bắt đầu</p>
          </div>
        ) : (
          <div className="space-y-3">
            {employees.map((employee) => (
              <div
                key={employee.id}
                className="p-4 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                onClick={() => onViewEmployee(employee)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-slate-900">{employee.name}</h3>
                    <p className="text-sm text-slate-600">{employee.position}</p>
                  </div>
                  <Badge className={employee.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'}>
                    {employee.is_active ? 'Đang làm' : 'Nghỉ việc'}
                  </Badge>
                </div>
                
                <div className="space-y-1 text-sm text-slate-600">
                  {employee.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3 h-3" />
                      <span>{employee.email}</span>
                    </div>
                  )}
                  {employee.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3 h-3" />
                      <span>{employee.phone}</span>
                    </div>
                  )}
                  {employee.specialties && employee.specialties.length > 0 && (
                    <p className="text-emerald-600">
                      Chuyên môn: {employee.specialties.join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-3">
                  <PermissionGuard module="employees" action="update">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditEmployee(employee);
                      }}
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      Sửa
                    </Button>
                  </PermissionGuard>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewEmployee(employee);
                    }}
                    className="flex-1"
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    Xem chi tiết
                  </Button>
                  <PermissionGuard module="employees" action="delete">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteEmployee(employee.id);
                      }}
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