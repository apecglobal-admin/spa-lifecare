import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Calendar } from 'lucide-react';

const COLORS = {
  scheduled: '#3b82f6', // blue-500
  confirmed: '#10b981', // emerald-500
  in_progress: '#f59e0b', // amber-500
  completed: '#22c55e', // green-500
  cancelled: '#ef4444', // red-500
  no_show: '#64748b', // slate-500
};
const STATUS_NAMES = {
  scheduled: 'Đã lên lịch',
  confirmed: 'Đã xác nhận',
  in_progress: 'Đang thực hiện',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
  no_show: 'Không đến'
};

export default function AppointmentStatusChart({ data }) {
  const chartData = Object.keys(data)
    .filter(key => data[key] > 0)
    .map(key => ({
      name: STATUS_NAMES[key] || key,
      value: data[key],
      color: COLORS[key] || '#cccccc'
    }));

  return (
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <Calendar className="w-5 h-5 text-emerald-600" />
          Trạng thái Lịch hẹn (Tháng này)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            Không có dữ liệu lịch hẹn.
          </div>
        ) : (
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  nameKey="name"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [value, name]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}