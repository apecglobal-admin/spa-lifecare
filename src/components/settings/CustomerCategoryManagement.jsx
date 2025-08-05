
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Tag, Percent, Plus, X } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { PermissionGuard } from '../auth/PermissionGuard';

export default function CustomerCategoryManagement({ categories, onEdit, onDelete, isLoading, onAdd, onClose }) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array(3).fill(0).map((_, i) => (
          <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Skeleton className="w-24 h-6 rounded-full" />
              <Skeleton className="w-16 h-5" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="w-8 h-8" />
              <Skeleton className="w-8 h-8" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
          <Tag className="w-5 h-5 text-emerald-600" />
          Quản lý Loại khách hàng
        </h3>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      <div className="mb-4">
        <PermissionGuard module="customers" action="create">
          <Button onClick={onAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Thêm loại mới
          </Button>
        </PermissionGuard>
      </div>
      
      {categories.length === 0 ? (
        <p className="text-slate-500 text-center py-4">Chưa có loại khách hàng nào được tạo.</p>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border">
              <div className="flex items-center gap-4 flex-wrap">
                <Badge
                  style={{ backgroundColor: category.color || '#e2e8f0', color: '#1e293b' }}
                  className="text-sm border"
                >
                  {category.name}
                </Badge>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Percent className="w-4 h-4" />
                    <span>Chiết khấu: {category.discount_percentage || 0}%</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <PermissionGuard module="customers" action="update">
                  <Button variant="ghost" size="icon" onClick={() => onEdit(category)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                </PermissionGuard>
                <PermissionGuard module="customers" action="delete">
                  <Button variant="ghost" size="icon" onClick={() => onDelete(category.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </PermissionGuard>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
