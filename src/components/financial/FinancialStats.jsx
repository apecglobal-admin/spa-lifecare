
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, TrendingUp, TrendingDown, CreditCard } from "lucide-react";
import { startOfMonth, endOfMonth, isThisMonth, isToday, startOfWeek, endOfWeek, startOfQuarter, endOfQuarter, startOfYear, endOfYear, isThisWeek, isThisQuarter, isThisYear } from "date-fns";

export default function FinancialStats({ transactions, isLoading, timeFilter = "current_month" }) {
  const calculateStats = () => {
    if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
      return {
        totalRevenue: 0,
        periodRevenue: 0,
        todayRevenue: 0,
        refundAmount: 0,
        periodLabel: 'Tổng doanh thu'
      };
    }

    const today = new Date();
    const revenueTypes = ['payment', 'package_purchase', 'service_payment'];

    // Calculate total revenue (all time)
    const totalRevenue = transactions
      .filter(t => revenueTypes.includes(t.transaction_type))
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    // Calculate period-specific revenue based on timeFilter
    let periodStart, periodEnd, periodLabel;
    switch (timeFilter) {
      case "current_week":
        periodStart = startOfWeek(today, { weekStartsOn: 1 });
        periodEnd = endOfWeek(today, { weekStartsOn: 1 });
        periodLabel = "Tuần này";
        break;
      case "current_month":
        periodStart = startOfMonth(today);
        periodEnd = endOfMonth(today);
        periodLabel = "Tháng này";
        break;
      case "current_quarter":
        periodStart = startOfQuarter(today);
        periodEnd = endOfQuarter(today);
        periodLabel = "Quý này";
        break;
      case "current_year":
        periodStart = startOfYear(today);
        periodEnd = endOfYear(today);
        periodLabel = "Năm này";
        break;
      case "custom_month":
        periodLabel = "Tháng đã chọn";
        // For custom filters, we'll use all filtered transactions as period data
        break;
      case "custom_quarter":
        periodLabel = "Quý đã chọn";
        break;
      case "custom_year":
        periodLabel = "Năm đã chọn";
        break;
      default: // Fallback for unrecognized timeFilter, e.g., if a new filter is added without updating this component
        periodStart = startOfMonth(today);
        periodEnd = endOfMonth(today);
        periodLabel = "Tháng này";
    }

    // For custom filters, use all filtered transactions
    let periodRevenue;
    if (timeFilter.startsWith('custom_')) {
      periodRevenue = transactions
        .filter(t => revenueTypes.includes(t.transaction_type))
        .reduce((sum, t) => sum + (t.amount || 0), 0);
    } else {
      periodRevenue = transactions
        .filter(t => {
          const txnDate = new Date(t.transaction_date);
          return revenueTypes.includes(t.transaction_type) &&
                 txnDate >= periodStart && txnDate <= periodEnd;
        })
        .reduce((sum, t) => sum + (t.amount || 0), 0);
    }

    const todayRevenue = transactions
      .filter(t => {
        return revenueTypes.includes(t.transaction_type) &&
               isToday(new Date(t.transaction_date));
      })
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const refundAmount = transactions
      .filter(t => t.transaction_type === 'refund')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    return {
      totalRevenue: totalRevenue || 0,
      periodRevenue: periodRevenue || 0,
      todayRevenue: todayRevenue || 0,
      refundAmount: refundAmount || 0,
      periodLabel
    };
  };

  const stats = calculateStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        {Array(4).fill(0).map((_, i) => (
          <Card key={i} className="bg-white border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-16" />
                </div>
                <Skeleton className="h-12 w-12 rounded-xl" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
      <Card className="bg-white border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Tổng doanh thu</p>
              <p className="text-2xl font-bold text-slate-900">{Number(stats.totalRevenue || 0).toLocaleString('vi-VN')}đ</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500 bg-opacity-20">
              <DollarSign className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">{stats.periodLabel}</p>
              <p className="text-2xl font-bold text-slate-900">{Number(stats.periodRevenue || 0).toLocaleString('vi-VN')}đ</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500 bg-opacity-20">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Doanh thu hôm nay</p>
              <p className="text-2xl font-bold text-slate-900">{Number(stats.todayRevenue || 0).toLocaleString('vi-VN')}đ</p>
            </div>
            <div className="p-3 rounded-xl bg-purple-500 bg-opacity-20">
              <CreditCard className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Tổng hoàn tiền</p>
              <p className="text-2xl font-bold text-slate-900">{Number(stats.refundAmount || 0).toLocaleString('vi-VN')}đ</p>
            </div>
            <div className="p-3 rounded-xl bg-red-500 bg-opacity-20">
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
