import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Edit, Trash2, Building, Plus } from 'lucide-react';
import { PermissionGuard } from '../auth/PermissionGuard';

export default function RoomTypeList({ roomTypes, onEdit, onDelete, isLoading, onAdd }) {
  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="w-5 h-5 text-emerald-600" />
            Loại phòng
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="p-4 border border-slate-100 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-emerald-600" />
            Loại phòng
            <Badge variant="secondary" className="ml-2">{roomTypes.length}</Badge>
          </div>
          <PermissionGuard module="rooms" action="create">
            <Button onClick={onAdd} size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Thêm loại phòng
            </Button>
          </PermissionGuard>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {roomTypes.length === 0 ? (
          <div className="text-center py-8">
            <Building className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Chưa có loại phòng nào</p>
            <p className="text-sm text-slate-400 mt-1">Thêm loại phòng đầu tiên để bắt đầu</p>
          </div>
        ) : (
          <div className="space-y-3">
            {roomTypes.map((roomType) => (
              <div key={roomType.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border">
                <div className="flex items-center gap-4 flex-wrap">
                  <Badge
                    style={{ backgroundColor: roomType.color || '#e2e8f0', color: '#1e293b' }}
                    className="text-sm border"
                  >
                    {roomType.name}
                  </Badge>
                  {roomType.description && (
                    <span className="text-sm text-slate-600">{roomType.description}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <PermissionGuard module="rooms" action="update">
                    <Button variant="ghost" size="icon" onClick={() => onEdit(roomType)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                  </PermissionGuard>
                  <PermissionGuard module="rooms" action="delete">
                    <Button variant="ghost" size="icon" onClick={() => onDelete(roomType.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </PermissionGuard>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}