
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Edit, Eye, Building } from 'lucide-react';
import { PermissionGuard } from '../auth/PermissionGuard';

export default function CustomerList({ customers, onEditCustomer, onViewCustomer, isLoading, showBranchColumn = false }) {

  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            Danh sách khách hàng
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
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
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
          Danh sách khách hàng
          <Badge variant="secondary" className="ml-2">{customers.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {customers.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Không tìm thấy khách hàng nào</p>
          </div>
        ) : (
          <div className="space-y-3">
            {customers.map((customer) => (
              <div key={customer.id} className="p-4 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <h3 className="font-medium text-slate-900">{customer.name}</h3>
                    <p className="text-sm text-slate-600">{customer.phone}</p>
                    {showBranchColumn && (
                      <div className="flex items-center gap-2 mt-1">
                        <Building className="w-3 h-3 text-slate-400" />
                        <span className="text-xs text-slate-500">{customer.branch_name}</span>
                      </div>
                    )}
                  </div>
                  {customer.category && (
                    <Badge style={{ backgroundColor: customer.category.color, color: '#1e293b' }}>
                      {customer.category.name}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <PermissionGuard module="customers" action="update">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEditCustomer(customer)}
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      Sửa
                    </Button>
                  </PermissionGuard>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onViewCustomer(customer)}
                    className="flex-1"
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    Xem chi tiết
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
