
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Eye, Phone, Mail, MapPin, Package, Calendar, Building, CreditCard } from "lucide-react";
import { format } from "date-fns";

export default function CustomerPackageList({ customers, onViewCustomer, isLoading, showBranchColumn = false }) {
  const getCustomerTypeColor = (type) => {
    switch (type) {
      case 'vip':
        return 'bg-amber-100 text-amber-800';
      case 'regular':
        return 'bg-emerald-100 text-emerald-800';
      case 'new':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  const getCustomerTypeLabel = (type) => {
    switch (type) {
      case 'vip': return 'VIP';
      case 'regular': return 'Thân thiết';
      case 'new': return 'Mới';
      default: return 'Khác';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            Khách hàng đã mua gói
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="p-4 border border-slate-100 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-36" />
              </div>
              <div className="flex gap-2 mt-3">
                <Skeleton className="h-8 w-20" />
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
          <Users className="w-5 h-5 text-emerald-600" />
          Khách hàng đã mua gói
          <Badge variant="secondary" className="ml-2">
            {customers.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {customers.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Chưa có khách hàng nào mua gói</p>
            <p className="text-sm text-slate-400 mt-1">Bán gói dịch vụ đầu tiên để bắt đầu</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {customers.map((customer) => {
              const totalPackages = customer.packages.length;
              const activePackages = customer.packages.filter(pkg => pkg.status === 'active').length;
              const totalValue = customer.packages.reduce((sum, pkg) => sum + (pkg.total_price || 0), 0);
              const uniqueBranches = [...new Set(customer.packages.map(pkg => pkg.branch_name))];

              const pendingPackages = customer.packages.filter(pkg => 
                (pkg.payment_status === 'pending' || pkg.payment_status === 'partial') && 
                (pkg.amount_remaining > 0)
              );
              const hasPendingPayments = pendingPackages.length > 0;
              const totalPendingAmount = pendingPackages.reduce((sum, pkg) => sum + (pkg.amount_remaining || 0), 0);

              return (
                <div
                  key={customer.id}
                  className={`p-4 border rounded-lg hover:shadow-md transition-all duration-200 bg-white ${hasPendingPayments ? 'border-amber-300 ring-1 ring-amber-300' : 'border-slate-200'}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900 text-lg">{customer.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={getCustomerTypeColor(customer.customer_type)}>
                          {getCustomerTypeLabel(customer.customer_type)}
                        </Badge>
                        <Badge className="bg-emerald-100 text-emerald-800">
                          {totalPackages} gói
                        </Badge>
                        {activePackages > 0 && (
                          <Badge className="bg-blue-100 text-blue-800">
                            {activePackages} đang dùng
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-slate-600 mb-4">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      <span>{customer.phone}</span>
                    </div>
                    {customer.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        <span className="truncate">{customer.email}</span>
                      </div>
                    )}
                    {showBranchColumn && uniqueBranches.length > 0 && (
                      <div className="flex items-center gap-2 md:col-span-2">
                        <Building className="w-4 h-4" />
                        <span>Chi nhánh: {uniqueBranches.join(', ')}</span>
                      </div>
                    )}
                  </div>

                  {/* Pending Payment Alert - chỉ hiển thị khi có số tiền chờ thanh toán > 0 */}
                  {hasPendingPayments && totalPendingAmount > 0 && (
                    <div className="mb-4 p-3 bg-amber-50 border-l-4 border-amber-400 rounded-md">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-amber-900 flex items-center gap-2">
                            <CreditCard className="w-4 h-4" />
                            Gói chờ thanh toán
                          </p>
                          <p className="text-sm text-red-600 font-bold mt-1">
                            Còn thiếu: {totalPendingAmount.toLocaleString('vi-VN')}đ
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Footer with action button */}
                  <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                    <p className="text-sm text-slate-600">
                      Tổng giá trị gói: <span className="font-bold text-emerald-600 text-base">{totalValue.toLocaleString('vi-VN')}đ</span>
                    </p>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => onViewCustomer(customer)}
                      className={hasPendingPayments && totalPendingAmount > 0 ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'}
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      {hasPendingPayments && totalPendingAmount > 0 ? 'Xem & Thu tiền' : 'Xem chi tiết'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
