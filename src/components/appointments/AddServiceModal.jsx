
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectSeparator } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
// Re-added CreditCard, User, Building as they are used in the updated UI
import { X, Save, Package, Sparkles, Percent, Plus, Trash2, Check, CreditCard, User, Building } from "lucide-react"; 
import { useAlert } from '../shared/AlertContext';
import { CustomerPackage } from "@/api/entities";
import { Customer } from "@/api/entities";
import { CustomerCategory } from "@/api/entities";
import { format } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

export default function AddServiceModal({
  appointment,
  services,
  employees,
  rooms,
  isOpen,
  onClose,
  onSave, // Note: The onSave function will now receive an array of services
}) {
  const { showAlert } = useAlert();
  
  // State to hold selected services, each with its own details like employee, room, commission
  const [selectedServices, setSelectedServices] = useState([]); 
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerPackages, setCustomerPackages] = useState([]);
  const [customerDiscount, setCustomerDiscount] = useState(0);
  const [bookingType, setBookingType] = useState("");
  const [availableServices, setAvailableServices] = useState([]);
  const [currentService, setCurrentService] = useState(null); // State to hold the current in-progress service
  const [openServicePicker, setOpenServicePicker] = useState(false); // State for service selection popover

  // Find the in-progress service to display
  useEffect(() => {
    if (appointment?.services_performed) {
      const inProgressService = appointment.services_performed.find(s => s.status === 'in_progress');
      setCurrentService(inProgressService);
    }
  }, [appointment]);

  // Load customer packages and discount when modal opens
  useEffect(() => {
    if (isOpen && appointment?.customer_id) {
      const fetchCustomerData = async () => {
        try {
          const [packages, customerData] = await Promise.all([
            CustomerPackage.filter({ customer_id: appointment.customer_id, status: 'active' }),
            Customer.get(appointment.customer_id),
          ]);
          
          setCustomerPackages(packages);
          
          if (customerData?.customer_category_id) {
            const category = await CustomerCategory.get(customerData.customer_category_id);
            setCustomerDiscount(category?.discount_percentage || 0);
          } else {
            setCustomerDiscount(0);
          }

          if (packages.length === 0) {
            setBookingType("individual"); // Default to individual if no packages
          } else {
            setBookingType(""); // Clear booking type if packages are available
          }
        } catch (error) {
          console.error("Error fetching customer data for modal:", error);
          showAlert({ title: "Lỗi", message: "Không thể tải dữ liệu khách hàng.", type: "error" });
          setBookingType("individual"); // Default to individual on error
        }
      };
      fetchCustomerData();
    } else {
      // Reset when closed or no customer
      setCustomerPackages([]);
      setCustomerDiscount(0);
      setBookingType("");
    }
  }, [isOpen, appointment?.customer_id, showAlert]);

  // Update available services based on booking type
  useEffect(() => {
    if (bookingType === "individual") {
      setAvailableServices(services);
    } else if (bookingType && bookingType !== "individual") {
      const selectedPackage = customerPackages.find(pkg => pkg.id === bookingType);
      if (selectedPackage) {
        const packageServices = selectedPackage.services_remaining
          ?.filter(s => s.remaining_quantity > 0)
          .map(service => {
            const serviceDetails = services.find(s => s.id === service.service_id);
            return serviceDetails ? { ...serviceDetails, remainingQuantity: service.remaining_quantity } : null;
          }).filter(Boolean);
        
        setAvailableServices(packageServices || []);
      }
    } else {
      setAvailableServices([]);
    }
    // Reset selected services when booking type changes
    setSelectedServices([]); 
  }, [bookingType, customerPackages, services]);

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedServices([]);
      setBookingType("");
    }
  }, [isOpen]);

  const calculateCommissionBasePrice = (service) => {
    if (!service.is_from_package) {
      return service.final_price || 0;
    }
    
    const customerPackage = customerPackages.find(pkg => pkg.id === service.customer_package_id);
    if (customerPackage) {
      const packageService = customerPackage.services_remaining?.find(s => s.service_id === service.service_id);
      if (packageService && packageService.total_quantity > 0) {
        return Math.round((customerPackage.total_price || 0) / packageService.total_quantity);
      }
    }
    return 0;
  };

  const handleAddService = (serviceToAdd) => {
    const isAlreadySelected = selectedServices.some(s => s.service_id === serviceToAdd.id);
    if (isAlreadySelected) return;

    let newService;
    if (bookingType === 'individual') {
      const servicePrice = Number(serviceToAdd.price) || 0;
      const discountedPrice = servicePrice * (1 - (customerDiscount / 100));
      
      newService = {
        service_id: serviceToAdd.id,
        service_name: serviceToAdd.name,
        price: servicePrice,
        discount_percentage: customerDiscount,
        final_price: Math.round(discountedPrice),
        is_from_package: false,
        customer_package_id: null,
        employee_id: "",
        employee_name: "", // Added as per outline
        room_id: "",
        room_name: "",   // Added as per outline
        status: "pending", // Added as per outline
        commission_amount: 0,
        commission_rate: 0,
      };
    } else {
      newService = {
        service_id: serviceToAdd.id,
        service_name: serviceToAdd.name,
        price: Number(serviceToAdd.price) || 0, // Original service price, not final price
        discount_percentage: 0,
        final_price: 0, // Package services are considered free at the point of use
        is_from_package: true,
        customer_package_id: bookingType, // bookingType holds the package ID
        employee_id: "",
        employee_name: "", // Added as per outline
        room_id: "",
        room_name: "",   // Added as per outline
        status: "pending", // Added as per outline
        commission_amount: 0,
        commission_rate: 0,
      };
    }
    
    setSelectedServices(prev => [...prev, newService]);
    setOpenServicePicker(false); // Close popover after selection
  };

  const handleRemoveService = (serviceId) => {
    setSelectedServices(prev => prev.filter(s => s.service_id !== serviceId));
  };

  // Renamed from updateServiceField to handleServiceChange and preserved commission logic
  const handleServiceChange = (serviceId, field, value) => {
    setSelectedServices(prev => prev.map(service => {
      if (service.service_id === serviceId) {
        const updatedService = { ...service, [field]: value };
        
        // Recalculate commission when rate or other relevant fields change (preserved functionality)
        if (field === 'commission_rate') {
          const rate = Number(value) || 0;
          const basePrice = calculateCommissionBasePrice(updatedService);
          updatedService.commission_amount = Math.round((basePrice * rate) / 100);
        }
        
        return updatedService;
      }
      return service;
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedServices.length === 0) {
      showAlert({ title: "Thiếu thông tin", message: "Vui lòng chọn ít nhất một dịch vụ.", type: "warning" });
      return;
    }

    // Validate that all services have required fields as per outline
    const incompleteServices = selectedServices.filter(service => 
      !service.employee_id || !service.room_id
    );
    
    if (incompleteServices.length > 0) {
      showAlert({ title: "Lỗi", message: "Vui lòng chọn nhân viên và phòng cho tất cả dịch vụ.", type: "error" });
      return;
    }
    
    setIsSubmitting(true);
    try {
      // Prepare services data for saving as per outline
      const servicesToAdd = selectedServices.map(service => ({
        ...service,
        appointment_id: appointment.id,
        customer_id: appointment.customer_id,
        appointment_date: appointment.appointment_date,
        start_time: appointment.start_time, // Assuming start_time and end_time are fixed for the appointment
        end_time: appointment.end_time,
        created_at: new Date().toISOString(), // Add creation timestamp
        updated_at: new Date().toISOString(), // Add update timestamp
      }));

      // Call onSave with the array of services (changed signature)
      await onSave(servicesToAdd); 
      
      // Reset state and close modal on success
      setSelectedServices([]);
      setBookingType("");
      onClose(); 
    } catch (error) {
      console.error("Lỗi khi thêm dịch vụ:", error);
      showAlert({ title: "Lỗi", message: "Không thể thêm dịch vụ. Vui lòng thử lại.", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  // Calculate total price safely
  const totalPrice = selectedServices.reduce((sum, service) => sum + (service.final_price || 0), 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      {/* Card width changed to max-w-3xl as per outline */}
      <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* CardHeader styling changed as per outline */}
        <CardHeader className="border-b border-slate-100">
          <div className="flex justify-between items-center">
            {/* CardTitle content and icon changed as per outline */}
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Thêm dịch vụ cho lịch hẹn
            </CardTitle>
            {/* Button icon size changed as per outline */}
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          {/* Original CardHeader customer info and currentService display moved */}
        </CardHeader>
        
        {/* CardContent padding changed as per outline */}
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer info section added as per outline */}
            <div className="p-4 bg-slate-50 rounded-lg">
              <h3 className="font-medium text-slate-900 mb-2">Thông tin khách hàng</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-600">Khách hàng:</span>
                  <span className="ml-2 font-medium">{appointment?.customer_name}</span>
                </div>
                <div>
                  <span className="text-slate-600">Ngày hẹn:</span>
                  <span className="ml-2 font-medium">{format(new Date(appointment?.appointment_date), 'dd/MM/yyyy')}</span>
                </div>
                {customerDiscount > 0 && (
                  <div className="flex items-center gap-2">
                    <Percent className="w-4 h-4 text-orange-600" />
                    <span className="text-slate-600">Chiết khấu:</span>
                    <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                      {customerDiscount}%
                    </Badge>
                  </div>
                )}
              </div>
            </div>

            {/* Current service display - Moved here from original CardHeader */}
            {currentService && (
            <div className="p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded-r-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-yellow-800">Dịch vụ đang thực hiện</p>
                  <p className="text-sm text-slate-600">
                    {currentService.service_name} - {currentService.employee_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Bắt đầu: {currentService.start_time ? format(new Date(currentService.start_time), 'HH:mm dd/MM') : 'Chưa rõ'}
                  </p>
                </div>
                <Badge className="bg-yellow-100 text-yellow-800">
                  Đang làm
                </Badge>
              </div>
              <p className="text-xs text-yellow-700 mt-2">
                ⚠️ Dịch vụ này sẽ được tự động ghi nhận hoàn thành khi bạn thêm dịch vụ mới
              </p>
            </div>
          )}

            {/* Booking Type Selection as per outline */}
            <div className="space-y-2">
              <Label>Loại đặt lịch</Label>
              <Select value={bookingType} onValueChange={setBookingType} required={customerPackages.length > 0}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại đặt lịch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      Dịch vụ lẻ
                    </div>
                  </SelectItem>
                  {customerPackages.length > 0 && (
                    <>
                      <SelectSeparator />
                      {customerPackages.map(pkg => (
                        <SelectItem key={pkg.id} value={pkg.id}>
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-2">
                              <Package className="w-4 h-4" />
                              {pkg.package_name}
                            </div>
                            <Badge variant="outline" className="ml-2">
                              {pkg.services_remaining?.filter(s => s.remaining_quantity > 0).length || 0} dịch vụ
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Service Selection as per outline */}
            <div className="space-y-2">
              <Label>Dịch vụ</Label>
              <Popover open={openServicePicker} onOpenChange={setOpenServicePicker}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start font-normal" disabled={!bookingType}>
                    <Plus className="w-4 h-4 mr-2" />
                    Thêm dịch vụ...
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                  <Command>
                    <CommandInput placeholder="Tìm dịch vụ..." />
                    <CommandList>
                      <CommandEmpty>Không có dịch vụ phù hợp.</CommandEmpty>
                      <CommandGroup>
                        {availableServices.map((service) => {
                          const isSelected = selectedServices.some(s => s.service_id === service.id);
                          return (
                            <CommandItem
                              key={service.id}
                              value={service.name}
                              onSelect={() => handleAddService(service)}
                              disabled={isSelected}
                              className="flex justify-between w-full"
                            >
                              <div className="flex items-center">
                                <Check className={`mr-2 h-4 w-4 ${isSelected ? "opacity-100" : "opacity-0"}`} />
                                {service.name}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-slate-500">{Number(service.price || 0).toLocaleString('vi-VN')}đ</span>
                                {service.remainingQuantity && (
                                  <Badge variant="secondary">Còn {service.remainingQuantity}</Badge>
                                )}
                              </div>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Selected Services List as per outline, re-inserted commission section */}
            {selectedServices.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-lg">
                <p className="text-slate-500">Chưa có dịch vụ nào được chọn</p>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="font-medium text-slate-900">Dịch vụ đã chọn ({selectedServices.length})</h3>
                <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
                  {selectedServices.map((service) => (
                    <div key={service.service_id} className="p-4 border border-slate-200 rounded-lg">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="font-medium text-slate-900">{service.service_name}</h4>
                          <div className="flex items-center gap-4 text-sm text-slate-600 mt-1">
                            <span>Giá: {Number(service.price || 0).toLocaleString('vi-VN')}đ</span>
                            {service.discount_percentage > 0 && (
                              <span className="text-orange-600">Giảm {service.discount_percentage}%</span>
                            )}
                            <span className="font-semibold text-emerald-600">
                              Thành tiền: {Number(service.final_price || 0).toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                          {service.is_from_package && (
                            <Badge variant="outline" className="mt-2 text-purple-600 border-purple-200">Từ gói</Badge>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveService(service.service_id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4"> {/* Changed to 3 columns for commission */}
                        <div>
                          <Label className="text-sm">Nhân viên thực hiện *</Label>
                          <Select
                            value={service.employee_id}
                            onValueChange={(value) => {
                              const employee = employees.find(e => e.id === value);
                              handleServiceChange(service.service_id, 'employee_id', value);
                              handleServiceChange(service.service_id, 'employee_name', employee?.name || '');
                            }}
                            required
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Chọn nhân viên" />
                            </SelectTrigger>
                            <SelectContent>
                              {employees.map(emp => (
                                <SelectItem key={emp.id} value={emp.id}>
                                  <div className="flex items-center gap-2">
                                    <User className="w-4 h-4" />
                                    {emp.name} {emp.position ? `- ${emp.position}` : ''}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label className="text-sm">Phòng thực hiện *</Label>
                          <Select
                            value={service.room_id}
                            onValueChange={(value) => {
                              const room = rooms.find(r => r.id === value);
                              handleServiceChange(service.service_id, 'room_id', value);
                              handleServiceChange(service.service_id, 'room_name', room?.name || '');
                            }}
                            required
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Chọn phòng" />
                            </SelectTrigger>
                            <SelectContent>
                              {rooms.filter(room => room.status === 'available').map(room => (
                                <SelectItem key={room.id} value={room.id}>
                                  <div className="flex items-center gap-2">
                                    <Building className="w-4 h-4" />
                                    {room.name} {room.capacity ? `(Sức chứa: ${room.capacity})` : ''}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Commission fields - Re-inserted to preserve functionality */}
                        <div className="space-y-2">
                          <Label className="text-sm">Tỷ lệ hoa hồng (%)</Label>
                          <Input 
                            type="number" 
                            min="0" 
                            max="100" 
                            step="0.1"
                            value={service.commission_rate} 
                            onChange={(e) => handleServiceChange(service.service_id, 'commission_rate', e.target.value)} 
                            placeholder="0"
                            className="mt-1"
                          />
                          {service.commission_amount > 0 && (
                            <p className="text-xs text-orange-600 font-medium">
                              Hoa hồng: {Number(service.commission_amount || 0).toLocaleString('vi-VN')}đ
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Price as per outline */}
                <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-900">Tổng cộng:</span>
                    <span className="text-xl font-bold text-emerald-600">
                      {Number(totalPrice || 0).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Buttons as per outline */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                Hủy
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={isSubmitting || selectedServices.length === 0}
              >
                {isSubmitting ? (
                  <>Đang lưu...</>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Thêm {selectedServices.length} dịch vụ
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
