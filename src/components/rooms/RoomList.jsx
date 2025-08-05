import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Building, Edit, Trash2, Users, Settings, AlertTriangle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PermissionGuard } from "../auth/PermissionGuard";
import { Appointment } from "@/api/entities";

export default function RoomList({ rooms, onEditRoom, onDeleteRoom, onStatusChange, isLoading }) {
  const [roomOccupancy, setRoomOccupancy] = useState({});

  // Load room occupancy data
  useEffect(() => {
    const loadRoomOccupancy = async () => {
      if (rooms.length === 0) return;

      try {
        const appointments = await Appointment.list();
        const occupancyMap = {};

        // Initialize all rooms with 0 occupancy
        rooms.forEach(room => {
          occupancyMap[room.id] = { current: 0, users: [] };
        });

        // Count current users in each room
        appointments.forEach(apt => {
          if (apt.services_performed) {
            apt.services_performed.forEach(service => {
              if (service.status === 'in_progress' && service.room_id) {
                if (!occupancyMap[service.room_id]) {
                  occupancyMap[service.room_id] = { current: 0, users: [] };
                }
                occupancyMap[service.room_id].current += 1;
                occupancyMap[service.room_id].users.push({
                  customerName: apt.customer_name,
                  employeeName: service.employee_name,
                  serviceName: service.service_name
                });
              }
            });
          }
        });

        setRoomOccupancy(occupancyMap);
      } catch (error) {
        console.error('Lỗi tải thông tin sử dụng phòng:', error);
      }
    };

    loadRoomOccupancy();
  }, [rooms]);

  const getStatusColor = (status) => {
    const colors = {
      available: 'bg-emerald-100 text-emerald-800',
      maintenance: 'bg-orange-100 text-orange-800',
      cleaning: 'bg-blue-100 text-blue-800'
    };
    return colors[status] || 'bg-slate-100 text-slate-800';
  };

  const getStatusName = (status) => {
    const names = {
      available: 'Còn trống chỗ',
      maintenance: 'Bảo trì',
      cleaning: 'Vệ sinh'
    };
    return names[status] || status;
  };

  if (isLoading) {
    return (
      <Card className="bg-white border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="w-5 h-5 text-emerald-600" />
            Danh sách phòng
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => (
              <div key={i} className="p-4 border border-slate-100 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-20" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <Building className="w-5 h-5 text-emerald-600" />
          Danh sách phòng
          <Badge variant="secondary" className="ml-2">
            {rooms.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {rooms.length === 0 ? (
          <div className="text-center py-8">
            <Building className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">Chưa có phòng nào</p>
            <p className="text-sm text-slate-400 mt-1">Thêm phòng đầu tiên để bắt đầu</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => {
              const occupancy = roomOccupancy[room.id] || { current: 0, users: [] };
              const isInUse = occupancy.current > 0;
              const isFull = occupancy.current >= room.capacity;

              return (
                <div
                  key={room.id}
                  className={`p-4 border rounded-lg hover:shadow-md transition-all ${
                    isInUse ? 'border-amber-300 bg-amber-50' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">{room.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span 
                          className="inline-block w-3 h-3 rounded-full"
                          style={{ backgroundColor: room.room_type_color }}
                        ></span>
                        <p className="text-sm text-slate-600">{room.room_type_name}</p>
                      </div>
                    </div>
                    <Badge className={getStatusColor(room.status)}>
                      {getStatusName(room.status)}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2 text-sm text-slate-600 mb-4">
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span className={isInUse ? 'font-semibold' : ''}>
                        Sức chứa: {occupancy.current}/{room.capacity} người
                        {isFull && <span className="text-red-600 ml-1">(Đầy)</span>}
                      </span>
                    </div>
                    
                    {/* Hiển thị thông tin người đang sử dụng */}
                    {isInUse && (
                      <div className="mt-2 p-2 bg-amber-100 rounded text-xs">
                        <p className="font-medium text-amber-800 mb-1">Đang sử dụng:</p>
                        {occupancy.users.map((user, index) => (
                          <p key={index} className="text-amber-700">
                            • {user.customerName} ({user.serviceName})
                          </p>
                        ))}
                      </div>
                    )}
                    
                    {room.equipment && room.equipment.length > 0 && (
                      <div className="flex items-start gap-1">
                        <Settings className="w-3 h-3 mt-0.5" />
                        <span className="flex-1">
                          Thiết bị: {room.equipment.slice(0, 2).join(', ')}
                          {room.equipment.length > 2 && `... (+${room.equipment.length - 2})`}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <PermissionGuard module="rooms" action="update">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onEditRoom(room)}
                      >
                        <Edit className="w-3 h-3 mr-1" />
                        Sửa
                      </Button>
                    </PermissionGuard>
                    <PermissionGuard module="rooms" action="change_status">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="sm" variant="outline" disabled={isInUse}>
                            Trạng thái
                            {isInUse && <AlertTriangle className="w-3 h-3 ml-1 text-amber-500" />}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem 
                            onClick={() => onStatusChange(room.id, 'available')}
                            disabled={room.status === 'available'}
                          >
                            Còn trống chỗ
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onStatusChange(room.id, 'maintenance')}>
                            Bảo trì
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => onStatusChange(room.id, 'cleaning')}>
                            Vệ sinh
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </PermissionGuard>
                    <PermissionGuard module="rooms" action="delete">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onDeleteRoom(room.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        disabled={isInUse}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </PermissionGuard>
                  </div>

                  {isInUse && (
                    <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Không thể thay đổi trạng thái khi có người sử dụng
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}