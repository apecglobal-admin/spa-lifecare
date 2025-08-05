
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Save, CheckCircle, Calculator, Users, AlertTriangle, Package } from "lucide-react";
import { useAlert } from '../shared/AlertContext';
import { CustomerPackage } from '@/api/entities';

export default function CheckInModal({ appointment, employees, rooms, appointments, onConfirm, onCancel }) {
  const { showAlert } = useAlert();
  const [employeeId, setEmployeeId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [commissionRate, setCommissionRate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [servicePrice, setServicePrice] = useState(0);
  const [isLoadingPrice, setIsLoadingPrice] = useState(false);

  const firstService = appointment.services_performed?.[0];
  const isFromPackage = firstService?.is_from_package;

  // Tính giá dịch vụ cho commission
  useEffect(() => {
    const calculateServicePrice = async () => {
      if (!firstService) {
        setServicePrice(0);
        return;
      }

      setIsLoadingPrice(true);
      try {
        if (isFromPackage && firstService.customer_package_id) {
          // Dịch vụ từ gói - tính giá theo tỷ lệ: Giá gói / Số lần dịch vụ trong gói
          const customerPackage = await CustomerPackage.get(firstService.customer_package_id);
          if (customerPackage) {
            // Tìm dịch vụ cụ thể trong gói
            const packageService = customerPackage.services_remaining?.find(
              s => s.service_id === firstService.service_id
            );
            
            if (packageService && packageService.total_quantity > 0) {
              // Tính giá cho mỗi lần sử dụng = Giá gói / Tổng số lần của dịch vụ này
              const pricePerUse = (customerPackage.total_price || 0) / packageService.total_quantity;
              const serviceCommissionPrice = Math.round(pricePerUse);
              setServicePrice(serviceCommissionPrice);
              
              console.log(`Tính hoa hồng cho dịch vụ từ gói:
                - Tên gói: ${customerPackage.package_name}
                - Giá gói: ${(customerPackage.total_price || 0).toLocaleString('vi-VN')}đ
                - Dịch vụ: ${firstService.service_name}
                - Tổng số lần dịch vụ trong gói: ${packageService.total_quantity}
                - Giá cho mỗi lần = ${(customerPackage.total_price || 0).toLocaleString('vi-VN')}đ ÷ ${packageService.total_quantity} = ${serviceCommissionPrice.toLocaleString('vi-VN')}đ`);
            } else {
              console.warn('Không tìm thấy thông tin dịch vụ trong gói hoặc total_quantity = 0');
              setServicePrice(0);
            }
          } else {
            console.warn('Không tìm thấy thông tin gói khách hàng');
            setServicePrice(0);
          }
        } else {
          // Dịch vụ lẻ - sử dụng giá final_price
          setServicePrice(firstService.final_price || 0);
        }
      } catch (error) {
        console.error('Lỗi tính giá hoa hồng:', error);
        setServicePrice(firstService?.final_price || 0); // Fallback to original final_price on error
      } finally {
        setIsLoadingPrice(false);
      }
    };

    calculateServicePrice();
  }, [firstService, isFromPackage]);

  const commissionAmount = servicePrice > 0 && commissionRate > 0 ? 
    Math.round((servicePrice * Number(commissionRate)) / 100) : 0;

  // Enhanced room occupancy calculation with current usage display
  const getRoomOccupancy = (roomId) => {
    if (!roomId) return { current: 0, capacity: 0, currentUsers: [] };
    
    const room = rooms.find(r => r.id === roomId);
    if (!room) return { current: 0, capacity: 0, currentUsers: [] };

    // Find all services currently in progress in this room
    const servicesInRoom = [];
    appointments.forEach(apt => {
      if (apt.services_performed) {
        apt.services_performed.forEach(service => {
          if (service.status === 'in_progress' && service.room_id === roomId) {
            servicesInRoom.push({
              customerName: apt.customer_name,
              employeeName: service.employee_name,
              serviceName: service.service_name,
              startTime: service.start_time
            });
          }
        });
      }
    });
    
    return {
      current: servicesInRoom.length,
      capacity: room.capacity || 1,
      currentUsers: servicesInRoom
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!employeeId || !roomId) {
      showAlert({ title: "Thiếu thông tin", message: "Vui lòng chọn nhân viên và phòng.", type: "warning" });
      return;
    }

    const selectedEmployee = employees.find(emp => emp.id === employeeId);
    const selectedRoom = rooms.find(room => room.id === roomId);

    if (!selectedEmployee) {
      showAlert({ title: "Lỗi", message: "Nhân viên được chọn không hợp lệ hoặc không tồn tại.", type: "error" });
      return;
    }

    if (!selectedRoom) {
      showAlert({ title: "Lỗi", message: "Phòng được chọn không hợp lệ hoặc không tồn tại.", type: "error" });
      return;
    }

    // Check room capacity
    const occupancy = getRoomOccupancy(roomId);
    if (occupancy.current >= occupancy.capacity) {
      showAlert({ 
        title: "Phòng đã đầy", 
        message: `Phòng "${selectedRoom.name}" đã đủ sức chứa (${occupancy.current}/${occupancy.capacity}). Vui lòng chọn phòng khác.`, 
        type: "warning" 
      });
      return;
    }

    const commissionRateNumber = Number(commissionRate) || 0;

    setIsSubmitting(true);
    try {
      await onConfirm(appointment.id, employeeId, roomId, commissionAmount, commissionRateNumber);
    } catch (error) {
      console.error("Lỗi xác nhận check-in:", error);
      showAlert({ title: "Lỗi", message: "Đã xảy ra lỗi khi xác nhận check-in. Vui lòng thử lại.", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-lg bg-white">
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-slate-900">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              Xác nhận Check-in
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="mb-4">
            <p><span className="font-medium">Khách hàng:</span> {appointment.customer_name}</p>
            <div className="flex items-center gap-2">
              <span className="font-medium">Dịch vụ:</span> 
              <span>{firstService?.service_name || 'Chưa có dịch vụ'}</span>
              {isFromPackage && (
                <div className="flex items-center gap-1 text-purple-600 text-xs">
                  <Package className="w-3 h-3" />
                  <span>Từ gói</span>
                </div>
              )}
            </div>
            <p><span className="font-medium">Ngày hẹn:</span> {appointment.appointment_date}</p>
            {!isFromPackage && (
              <p><span className="font-medium">Giá dịch vụ:</span> <span className="text-emerald-600 font-semibold">{(firstService?.final_price || 0).toLocaleString('vi-VN')}đ</span></p>
            )}
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="employee_id">Chọn nhân viên *</Label>
              <Select value={employeeId} onValueChange={setEmployeeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn nhân viên thực hiện" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name} - {employee.position}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="room_id">Chọn phòng *</Label>
              <Select value={roomId} onValueChange={setRoomId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn phòng thực hiện" />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((room) => {
                    const occupancy = getRoomOccupancy(room.id);
                    const isFull = occupancy.current >= occupancy.capacity;
                    
                    return (
                      <SelectItem 
                        key={room.id} 
                        value={room.id}
                        disabled={isFull}
                      >
                        <div className="flex flex-col w-full">
                          <div className="flex items-center justify-between">
                            <span>{room.name}</span>
                            <div className="flex items-center gap-2 ml-2">
                              <Users className="w-3 h-3" />
                              <span className={`text-xs ${isFull ? 'text-red-600' : 'text-slate-600'}`}>
                                {occupancy.current}/{occupancy.capacity}
                              </span>
                              {isFull && <AlertTriangle className="w-3 h-3 text-red-500" />}
                            </div>
                          </div>
                          {occupancy.currentUsers.length > 0 && (
                            <div className="text-xs text-slate-500 mt-1">
                              Đang sử dụng: {occupancy.currentUsers.map(u => u.customerName).join(', ')}
                            </div>
                          )}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <p className="text-xs text-slate-500">
                Hiển thị số người hiện tại/sức chứa tối đa và danh sách khách đang sử dụng
              </p>
            </div>

            {/* Commission Rate Input với giá tính hoa hồng */}
            <div className="space-y-2">
              <Label htmlFor="commission_rate">Tỷ lệ hoa hồng (%)</Label>
              <Input
                id="commission_rate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                placeholder="15"
              />
              
              {/* Hiển thị thông tin tính hoa hồng */}
              {commissionRate && servicePrice > 0 && (
                <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 p-3 rounded border">
                  <Calculator className="w-4 h-4" />
                  <div className="flex-1">
                    {isFromPackage ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-purple-600 text-xs">
                          <Package className="w-3 h-3" />
                          <span>Dịch vụ từ gói</span>
                        </div>
                        <p className="text-xs text-slate-600">
                          <span className="font-medium">Công thức:</span> Hoa hồng = {commissionRate}% × (Giá gói ÷ Số lần dịch vụ)
                        </p>
                        <p className="text-xs text-slate-500">
                          Giá tính hoa hồng: {servicePrice.toLocaleString('vi-VN')}đ/lần
                        </p>
                        <p className="font-semibold text-emerald-600">
                          Hoa hồng: {commissionAmount.toLocaleString('vi-VN')}đ
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-semibold text-emerald-600">
                          Hoa hồng: {commissionAmount.toLocaleString('vi-VN')}đ
                        </p>
                        <p className="text-xs text-slate-500">
                          ({commissionRate}% của {servicePrice.toLocaleString('vi-VN')}đ)
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              <p className="text-xs text-slate-500">
                {isFromPackage ? 
                  "Hoa hồng được tính theo công thức: Tỷ lệ % × (Giá gói ÷ Số lần dịch vụ trong gói)" :
                  "Nhập tỷ lệ phần trăm hoa hồng cho nhân viên (ví dụ: 15 nghĩa là 15%)."
                }
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                Hủy
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isSubmitting || isLoadingPrice}>
                {isSubmitting ? 'Đang xử lý...' : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Xác nhận
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
