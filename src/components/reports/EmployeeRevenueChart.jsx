import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, LineChart, Line } from 'recharts';
import { Users, BarChart3 } from 'lucide-react';

const formatYAxis = (tickItem) => {
  const value = tickItem || 0;
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}tr`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(0)}k`;
  }
  return value;
};

export default function EmployeeRevenueChart({ data, title = "Biểu đồ doanh thu theo nhân viên", type = 'bar' }) {
  const safeData = data || [];

  const chartData = safeData
    .slice(0, 10)
    .map(emp => ({
      name: emp.employee_name?.length > 15 ? 
        emp.employee_name.substring(0, 15) + '...' : 
        emp.employee_name || 'N/A',
      fullName: emp.employee_name || 'N/A',
      revenue: emp.total_revenue || 0, // Doanh thu từ dịch vụ
      commission: emp.total_commission || 0, // Tổng hoa hồng (DV + Gói)
      appointments: emp.appointment_count || 0,
      packageSales: emp.package_sales_count || 0
    }));

  if (chartData.length === 0) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-900">
            <Users className="w-5 h-5 text-blue-600" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-16 text-slate-500">
            <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p>Không có dữ liệu doanh thu nhân viên.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const renderTooltip = (props) => {
    const { active, payload, label } = props;
    if (active && payload && payload.length) {
      const item = chartData.find(d => d.name === label);
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-slate-200">
          <p className="font-bold text-slate-800">{item ? item.fullName : label}</p>
          <p className="text-blue-600">{`Doanh thu DV: ${(payload[0]?.value || 0).toLocaleString('vi-VN')}đ`}</p>
          <p className="text-orange-600">{`Tổng hoa hồng: ${(item?.commission || 0).toLocaleString('vi-VN')}đ`}</p>
          <p className="text-slate-600">{`Số ca DV: ${item ? item.appointments : 'N/A'}`}</p>
          <p className="text-slate-600">{`Số gói bán: ${item ? item.packageSales : 'N/A'}`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <Users className="w-5 h-5 text-blue-600" />
          {title}
          {safeData.length > 10 && (
            <span className="text-sm font-normal text-slate-500 ml-2">(Top 10)</span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height: 350 }}>
          <ResponsiveContainer>
            {type === 'bar' ? (
              <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={formatYAxis} />
                <Tooltip content={renderTooltip} />
                <Legend />
                <Bar dataKey="revenue" fill="#3b82f6" name="Doanh thu DV" radius={[4, 4, 0, 0]} />
                <Bar dataKey="commission" fill="#f97316" name="Tổng Hoa hồng" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} angle={-45} textAnchor="end" height={80} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={formatYAxis} />
                <Tooltip content={renderTooltip} />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} activeDot={{ r: 8 }} name="Doanh thu DV" />
                <Line type="monotone" dataKey="commission" stroke="#f97316" strokeWidth={2} activeDot={{ r: 8 }} name="Tổng Hoa hồng" />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}