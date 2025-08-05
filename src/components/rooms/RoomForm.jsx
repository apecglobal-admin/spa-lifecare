import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Save, PlusCircle, Trash2, Users, AlertTriangle } from "lucide-react";
import { Appointment } from "@/api/entities";

export default function RoomForm({ room, roomTypes, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: room?.name || "",
    room_type_id: room?.room_type_id || "",
    capacity: room?.capacity || 1,
    equipment: room?.equipment || [],
    status: room?.status || "available",
    is_active: room?.is_active !== undefined ? room.is_active : true,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newEquipment, setNewEquipment] = useState("");
  const [roomOccupancy, setRoomOccupancy] = useState({ current: 0, users: [] });
  const [isCheckingOccupancy, setIsCheckingOccupancy] = useState(false);

  // Kiểm tra phòng có đang được sử dụng không
  useEffect(() => {
    const checkRoomOccupancy = async () => {
      if (!room?.id) {
        setRoomOccupancy({ current: 0, users: [] });
        return;
      }

      setIsCheckingOccupancy(true);
      try {
        // Lấy tất cả lịch hẹn có services đang in_progress trong phòng này
        const appointments = await Appointment.list();
        
        const usersInRoom = [];
        appointments.forEach(apt => {
          if (apt.services_performed) {
            apt.services_performed.forEach(service => {
              if (service.status === 'in_progress' && service.room_id === room.id) {
                usersInRoom.push({
                  customerName: apt.customer_name,
                  employeeName: service.employee_name,
                  serviceName: service.service_name,
                  startTime: service.start_time
                });
              }
            });
          }
        });

        setRoomOccupancy({
          current: usersInRoom.length,
          users: usersInRoom
        });
      } catch (error) {
        console.error('Lỗi kiểm tra sử dụng phòng:', error);
        setRoomOccupancy({ current: 0, users: [] });
      } finally {
        setIsCheckingOccupancy(false);
      }
    };

    checkRoomOccupancy();
  }, [room?.id]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addEquipment = () => {
    if (newEquipment.trim()) {
      setFormData(prev => ({
        ...prev,
        equipment: [...prev.equipment, newEquipment.trim()]
      }));
      setNewEquipment("");
    }
  };

  const removeEquipment = (index) => {
    setFormData(prev => ({
      ...prev,
      equipment: prev.equipment.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const dataToSave = {
      ...formData,
      capacity: Number(formData.capacity) || 1,
    };

    try {
      await onSave(dataToSave);
    } catch (error) {
      console.error('Lỗi lưu thông tin phòng:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Kiểm tra xem có thể chỉnh sửa sức chứa và trạng thái không
  const isRoomInUse = roomOccupancy.current > 0;
  const canEditCapacityAndStatus = !isRoomInUse;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">
              {room ? 'Sửa Phòng' : 'Thêm Phòng mới'}
            </h2>
            <Button variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="space-y-6">
            {/* Hiển thị thông tin sử dụng phòng nếu đang có người */}
            {room && isRoomInUse && (
              <div className="p-4 bg-amber-50 border-l-4 border-amber-400 rounded-r-lg">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <h4 className="font-semibold text-amber-800">Phòng đang có người sử dụng</h4>
                </div>
                <div className="text-sm text-amber-700 space-y-1">
                  <p className="font-medium">
                    Hiện tại: {roomOccupancy.current}/{room.capacity} người
                  </p>
                  {roomOccupancy.users.map((user, index) => (
                    <p key={index} className="text-xs">
                      • {user.customerName} - {user.serviceName} (NV: {user.employeeName})
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Tên phòng *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Phòng 101"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="room_type_id">Loại phòng *</Label>
              <Select
                value={formData.room_type_id}
                onValueChange={(value) => handleInputChange('room_type_id', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại phòng" />
                </SelectTrigger>
                <SelectContent>
                  {roomTypes.filter(rt => rt.is_active).map(roomType => (
                    <SelectItem key={roomType.id} value={roomType.id}>
                      {roomType.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="capacity">Sức chứa (người) *</Label>
              <Input
                id="capacity"
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) => handleInputChange('capacity', e.target.value)}
                disabled={room && !canEditCapacityAndStatus}
                className={room && !canEditCapacityAndStatus ? 'bg-slate-100' : ''}
              />
              {room && !canEditCapacityAndStatus && (
                <p className="text-xs text-amber-600 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Không thể thay đổi sức chứa khi phòng đang có người sử dụng
                </p>
              )}
            </div>

            {/* Status - only show for editing existing rooms */}
            {room && (
              <div className="space-y-2">
                <Label htmlFor="status">Trạng thái phòng</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => handleInputChange('status', value)}
                  disabled={!canEditCapacityAndStatus}
                >
                  <SelectTrigger className={!canEditCapacityAndStatus ? 'bg-slate-100' : ''}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Còn trống chỗ</SelectItem>
                    <SelectItem value="maintenance">Bảo trì</SelectItem>
                    <SelectItem value="cleaning">Vệ sinh</SelectItem>
                  </SelectContent>
                </Select>
                {!canEditCapacityAndStatus && (
                  <p className="text-xs text-amber-600 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Chỉ có thể thay đổi trạng thái khi không có ai sử dụng phòng
                  </p>
                )}
              </div>
            )}

            {/* Equipment */}
            <div className="space-y-4">
              <Label>Thiết bị</Label>
              
              <div className="flex gap-2">
                <Input
                  value={newEquipment}
                  onChange={(e) => setNewEquipment(e.target.value)}
                  placeholder="Nhập tên thiết bị"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addEquipment())}
                />
                <Button type="button" onClick={addEquipment} size="sm" variant="outline">
                  <PlusCircle className="w-4 h-4" />
                </Button>
              </div>
              
              {formData.equipment.length > 0 && (
                <div className="space-y-2">
                  {formData.equipment.map((eq, index) => (
                    <div key={index} className="flex items-center justify-between bg-slate-50 p-2 rounded">
                      <span className="text-sm">{eq}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeEquipment(index)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={isSubmitting || isCheckingOccupancy}
              >
                {isSubmitting ? (
                  <>Đang lưu...</>
                ) : isCheckingOccupancy ? (
                  <>Đang kiểm tra...</>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {room ? 'Cập nhật' : 'Tạo mới'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}