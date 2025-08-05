import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, LineChart, Line } from 'recharts';
import { BarChart2 } from 'lucide-react';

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

export default function RevenueReportChart({ data, type = 'bar' }) {
  const chartTitle = type === 'bar' ? 'Biểu đồ doanh thu theo ngày (Cột)' : 'Biểu đồ doanh thu theo ngày (Đường)';
  
  const safeData = data || [];

  return (
    <Card className="col-span-1 bg-white border-0 shadow-sm mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <BarChart2 className="w-5 h-5 text-purple-600" />
          {chartTitle}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height: 350 }}>
          <ResponsiveContainer>
            {type === 'bar' ? (
              <BarChart
                data={safeData}
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={formatYAxis} />
                <Tooltip
                  formatter={(value) => [`${(value || 0).toLocaleString('vi-VN')}đ`, 'Doanh thu']}
                  labelStyle={{ color: '#334155' }}
                  itemStyle={{ fontWeight: 'bold' }}
                />
                <Legend />
                <Bar dataKey="revenue" fill="#8884d8" name="Doanh thu" />
              </BarChart>
            ) : (
              <LineChart
                data={safeData}
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={formatYAxis} />
                <Tooltip
                  formatter={(value) => [`${(value || 0).toLocaleString('vi-VN')}đ`, 'Doanh thu']}
                  labelStyle={{ color: '#334155' }}
                  itemStyle={{ fontWeight: 'bold' }}
                />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#8884d8" strokeWidth={2} activeDot={{ r: 8 }} name="Doanh thu" />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}