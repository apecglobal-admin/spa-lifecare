
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Plus, Calendar, Users, Briefcase } from "lucide-react";

export default function QuickActions() {
  const actions = [
    {
      title: "Tạo lịch hẹn",
      description: "Lên lịch hẹn mới cho khách",
      icon: Calendar,
      href: createPageUrl("Appointments"),
      color: "bg-emerald-500 hover:bg-emerald-600"
    },
    {
      title: "Thêm khách hàng",
      description: "Tạo hồ sơ khách hàng mới",
      icon: Users,
      href: createPageUrl("Customers"),
      color: "bg-blue-500 hover:bg-blue-600"
    },
    {
      title: "Quản lý dịch vụ",
      description: "Cập nhật dịch vụ & gói",
      icon: Briefcase,
      href: createPageUrl("Services"),
      color: "bg-purple-500 hover:bg-purple-600"
    }
  ];

  return (
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <Plus className="w-5 h-5 text-emerald-600" />
          Tác vụ nhanh
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {actions.map((action) => (
          <Link key={action.title} to={action.href}>
            <Button
              variant="outline"
              className="w-full justify-start h-auto p-4 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
            >
              <div className={`p-2 rounded-lg ${action.color} mr-3`}>
                <action.icon className="w-4 h-4 text-white" />
              </div>
              <div className="text-left">
                <p className="font-medium text-slate-900">{action.title}</p>
                <p className="text-xs text-slate-500">{action.description}</p>
              </div>
            </Button>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
