import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { User, BarChart, TrendingUp } from "lucide-react";

export default function EmployeeRevenueReportTable({ data, isLoading }) {

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-1/2" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <TrendingUp className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-slate-700">Không có dữ liệu doanh thu</h3>
          <p className="text-sm text-slate-500 mt-1">
            Chưa có nhân viên nào hoàn thành dịch vụ hoặc bán gói để ghi nhận doanh thu/hoa hồng.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart className="w-5 h-5 text-blue-600" />
          Chi tiết doanh thu theo nhân viên
          <span className="text-sm font-normal text-slate-500 ml-2">({data.length} nhân viên)</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nhân viên</TableHead>
                <TableHead className="text-center">Số ca DV</TableHead>
                <TableHead className="text-center">Số gói bán</TableHead>
                <TableHead className="text-right">Doanh thu DV (VND)</TableHead>
                <TableHead className="text-right">Tổng hoa hồng (VND)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => (
                <TableRow key={row.employee_id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-slate-600" />
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{row.employee_name || 'Chưa có tên'}</div>
                        <div className="text-xs text-slate-500">{row.position || 'Chưa có chức vụ'}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">{row.appointment_count || 0}</TableCell>
                  <TableCell className="text-center">{row.package_sales_count || 0}</TableCell>
                  <TableCell className="text-right font-semibold text-emerald-600">
                    {(row.total_revenue || 0).toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-orange-600">
                    {(row.total_commission || 0).toLocaleString('vi-VN')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}