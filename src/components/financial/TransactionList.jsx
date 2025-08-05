
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, Edit, Trash2, Calendar, User, CreditCard } from "lucide-react";
import { format } from 'date-fns';
import { PermissionGuard } from '../auth/PermissionGuard';

export default function TransactionList({ transactions, onEditTransaction, onDeleteTransaction, isLoading }) {

  const getTransactionStyle = (type) => {
    switch(type) {
      case 'service_payment':
      case 'package_purchase':
      case 'payment':
        return {
          iconBg: 'bg-emerald-100',
          iconText: 'text-emerald-600',
        };
      case 'refund':
        return {
          iconBg: 'bg-red-100',
          iconText: 'text-red-600',
        };
      default:
        return {
          iconBg: 'bg-slate-100',
          iconText: 'text-slate-600',
        };
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {transactions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <DollarSign className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-2 text-sm font-medium text-slate-900">Không có giao dịch</h3>
            <p className="mt-1 text-sm text-slate-500">Chưa có giao dịch nào được ghi nhận.</p>
          </CardContent>
        </Card>
      ) : (
        transactions.map(transaction => {
          const style = getTransactionStyle(transaction.transaction_type);
          return (
            <div
              key={transaction.id}
              className="p-4 bg-white border border-slate-200/80 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300"
            >
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] items-start gap-4 mb-3">
                <div className="flex items-center gap-4 flex-1">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${style.iconBg}`}>
                    <CreditCard className={`w-5 h-5 ${style.iconText}`} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{transaction.description}</p>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <User className="w-3 h-3" />
                      <span>{transaction.customer_name}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-start md:items-end">
                  <p className={`text-lg font-bold ${transaction.transaction_type === 'refund' ? 'text-red-600' : 'text-slate-800'}`}>
                    {transaction.transaction_type === 'refund' ? '-' : ''}
                    {Number(transaction.amount || 0).toLocaleString('vi-VN')}đ
                  </p>
                  <Badge variant="outline" className="mt-1">
                    {transaction.payment_method}
                  </Badge>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 grid grid-cols-1 md:grid-cols-[1fr_auto] items-center gap-3">
                 <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" />
                      <span>{format(new Date(transaction.transaction_date), 'dd/MM/yyyy')}</span>
                    </div>
                    <Badge variant="outline" className={`text-xs ${transaction.status === 'completed' ? 'border-emerald-200 text-emerald-700 bg-emerald-50' : 'border-slate-200 text-slate-600 bg-slate-50'}`}>
                      {transaction.status === 'completed' ? 'Hoàn thành' : transaction.status}
                    </Badge>
                </div>

                <div className="flex items-center gap-2 justify-self-start md:justify-self-end">
                  {transaction.isRealTransaction ? (
                    <>
                      <PermissionGuard module="financial" action="update">
                        <Button variant="outline" size="sm" onClick={() => onEditTransaction(transaction)}>
                          <Edit className="w-3 h-3 mr-1" /> Sửa
                        </Button>
                      </PermissionGuard>
                      <PermissionGuard module="financial" action="delete">
                        <Button variant="outline" size="sm" onClick={() => onDeleteTransaction(transaction.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                          <Trash2 className="w-3 h-3 mr-1" /> Xóa
                        </Button>
                      </PermissionGuard>
                    </>
                  ) : (
                     <Badge variant="secondary">Từ gói dịch vụ</Badge>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
