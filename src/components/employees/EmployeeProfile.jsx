
import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  X, 
  Edit, 
  UserCheck, 
  Phone, 
  Mail, 
  Clock,
  Calendar
} from "lucide-react";
import { PermissionGuard } from "../auth/PermissionGuard";
import { formatTime } from "../utils/timeFormat";

export default function EmployeeProfile({ employee, onClose, onEdit }) {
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
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
              <span className="text-emerald-700 font-bold text-xl">{employee.name?.charAt(0)}</span>
            </div>
            <div>
              <CardTitle className="text-slate-900">{employee.name}</CardTitle>
              <CardDescription>Hồ sơ chi tiết nhân viên</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PermissionGuard module="employees" action="update">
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
      </CardHeader>
      
      <CardContent className="p-6 space-y-6">
        {/* Employee Basic Info */}
        <div className="bg-slate-50 p-4 rounded-lg">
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
          </div>
        </div>

        {/* Specialties */}
        {employee.specialties && employee.specialties.length > 0 && (
          <div>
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
          <div>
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

        {/* Statistics placeholder */}
        <div>
          <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            Thống kê
          </h4>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-3 bg-blue-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-blue-600">0</p>
              <p className="text-sm text-blue-700">Lịch hẹn tuần này</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-emerald-600">$0</p>
              <p className="text-sm text-emerald-700">Doanh thu tháng này</p>
            </div>
            <div className="p-3 bg-purple-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-purple-600">0</p>
              <p className="text-sm text-purple-700">Khách hàng phục vụ</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
