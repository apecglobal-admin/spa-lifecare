import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Line, Bar } from 'recharts';
import { TrendingUp } from 'lucide-react';

const formatYAxis = (tickItem) => {
  if (tickItem >= 1000000) {
    return `${(tickItem / 1000000).toFixed(1)}tr`;
  }
  if (tickItem >= 1000) {
    return `${(tickItem / 1000).toFixed(0)}k`;
  }
  return tickItem;
};

export default function RevenueChart({ data, type = 'line' }) {
  const ChartComponent = type === 'line' ? LineChart : BarChart;
  const DataComponent = type === 'line' 
    ? <Line type="monotone" dataKey="revenue" stroke="#8884d8" strokeWidth={2} activeDot={{ r: 8 }} name="Doanh thu" />
    : <Bar dataKey="revenue" fill="#8884d8" name="Doanh thu" radius={[4, 4, 0, 0]} />;

  return (
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer>
        <ChartComponent
          data={data}
          margin={{
            top: 5, right: 20, left: 10, bottom: 5,
          }}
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
          {DataComponent}
        </ChartComponent>
      </ResponsiveContainer>
    </div>
  );
}