
import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectSeparator } from "@/components/ui/select";
import { X, Save, Calendar, Package, Sparkles, Percent, ChevronsUpDown, Check, Plus, Trash2 } from "lucide-react";
import { CustomerPackage } from "@/api/entities";
import { Customer } from "@/api/entities";
import { CustomerCategory } from "@/api/entities";
import { Appointment } from '@/api/entities';
import { useSystemSettings } from "../shared/SystemSettingsContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";

export default function AppointmentForm({ appointment, customers, services, onSave, onCancel }) {
  const { settings } = useSystemSettings();
  const timeFormat = settings.time_format || '24h';

  // State for the main form data, now with an array for services
  const [formData, setFormData] = useState({
    customer_id: appointment?.customer_id || "",
    appointment_date: appointment?.appointment_date || new Date().toISOString().split('T')[0],
    start_time: appointment?.start_time || "09:00",
    end_time: appointment?.end_time || "10:00",
    notes: appointment?.notes || "",
    status: appointment?.status || "scheduled",
    services: appointment?.services_performed || [], // <-- Main change: array for services
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerPackages, setCustomerPackages] = useState([]);
  const [customerDiscount, setCustomerDiscount] = useState(0);
  const [bookingType, setBookingType] = useState("");
  const [availableServices, setAvailableServices] = useState([]);
  const [validationErrors, setValidationErrors] = useState({});

  // States for combobox controls
  const [openCustomerPicker, setOpenCustomerPicker] = useState(false);
  const [openServicePicker, setOpenServicePicker] = useState(false);

  // Load customer packages and discount when customer is selected
  useEffect(() => {
    if (formData.customer_id) {
      const fetchCustomerData = async () => {
        const [packages, customerData] = await Promise.all([
            CustomerPackage.filter({ customer_id: formData.customer_id, status: 'active' }),
            Customer.get(formData.customer_id)
        ]);
        setCustomerPackages(packages);

        if (customerData?.customer_category_id) {
            const category = await CustomerCategory.get(customerData.customer_category_id);
            setCustomerDiscount(category?.discount_percentage || 0);
        } else {
            setCustomerDiscount(0);
        }
        
        if (packages.length === 0) setBookingType("individual");
        else setBookingType("");
        
        setFormData(prev => ({ ...prev, services: [] })); // Reset services on customer change
      };
      fetchCustomerData();
    } else {
      setCustomerPackages([]);
      setBookingType("");
      setAvailableServices([]);
      setCustomerDiscount(0);
    }
  }, [formData.customer_id]);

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
                return serviceDetails ? { ...serviceDetails, remainingQuantity: service.remaining_quantity, customer_package_id: selectedPackage.id } : null;
            }).filter(Boolean);
        setAvailableServices(packageServices || []);
      }
    } else {
      setAvailableServices([]);
    }
  }, [bookingType, customerPackages, services]);

  const handleAddService = (service) => {
    const isAlreadyAdded = formData.services.some(s => s.service_id === service.id);
    if (isAlreadyAdded) return; // Prevent adding duplicates

    let newService;
    if (bookingType === 'individual') {
        const servicePrice = service.price || 0;
        const discountedPrice = servicePrice * (1 - (customerDiscount / 100));
        newService = {
            service_id: service.id,
            service_name: service.name,
            price: servicePrice,
            discount_percentage: customerDiscount,
            final_price: Math.round(discountedPrice),
            is_from_package: false,
            customer_package_id: null,
        };
    } else {
        // Service from package
        newService = {
            service_id: service.id,
            service_name: service.name,
            price: 0,
            discount_percentage: 0,
            final_price: 0,
            is_from_package: true,
            customer_package_id: service.customer_package_id,
        };
    }
    
    setFormData(prev => ({ ...prev, services: [...prev.services, newService] }));
    setOpenServicePicker(false);
  };
  
  const handleRemoveService = (serviceId) => {
    setFormData(prev => ({
        ...prev,
        services: prev.services.filter(s => s.service_id !== serviceId)
    }));
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.services.length === 0) {
        alert("Vui lòng chọn ít nhất một dịch vụ.");
        return;
    }
    
    setIsSubmitting(true);
    const total_price = formData.services.reduce((sum, s) => sum + s.final_price, 0);
    
    const dataToSave = {
      ...formData,
      services_performed: formData.services, // Map to correct backend field
      total_price: total_price
    };

    try {
      await onSave(dataToSave);
    } catch (error) {
      console.error('Lỗi lưu lịch hẹn:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalPrice = formData.services.reduce((sum, s) => sum + s.final_price, 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">{appointment ? 'Sửa Lịch hẹn' : 'Tạo Lịch hẹn mới'}</h2>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer Picker */}
          <div className="space-y-2">
            <Label htmlFor="customer_id">Khách hàng *</Label>
            <Popover open={openCustomerPicker} onOpenChange={setOpenCustomerPicker}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                  {formData.customer_id ? customers.find((c) => c.id === formData.customer_id)?.name : "Chọn khách hàng..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                  <CommandInput placeholder="Tìm khách hàng..." />
                  <CommandList>
                    <CommandEmpty>Không tìm thấy khách hàng.</CommandEmpty>
                    <CommandGroup>
                      {customers.map((c) => (
                        <CommandItem key={c.id} value={`${c.name} ${c.phone}`} onSelect={() => { setFormData(f => ({ ...f, customer_id: c.id })); setOpenCustomerPicker(false); }}>
                          <Check className={`mr-2 h-4 w-4 ${formData.customer_id === c.id ? "opacity-100" : "opacity-0"}`} />
                          {c.name} - {c.phone}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Booking Type and Service Picker */}
          {formData.customer_id && (
            <div className="p-4 border border-slate-200 rounded-lg space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Booking Type */}
                {customerPackages.length > 0 && (
                  <div className="space-y-2">
                    <Label>Loại đặt lịch</Label>
                    <Select value={bookingType} onValueChange={setBookingType} required>
                      <SelectTrigger><SelectValue placeholder="Chọn gói hoặc đặt lẻ" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="individual"><Sparkles className="w-4 h-4 mr-2 text-emerald-600 inline"/>Đặt dịch vụ lẻ</SelectItem>
                        <SelectSeparator />
                        {customerPackages.map((pkg) => (
                          <SelectItem key={pkg.id} value={pkg.id}>
                            <Package className="w-4 h-4 mr-2 text-purple-600 inline"/>{pkg.package_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                
                {/* Service Picker */}
                <div className="space-y-2">
                    <Label>Dịch vụ</Label>
                    <Popover open={openServicePicker} onOpenChange={setOpenServicePicker}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start font-normal" disabled={!bookingType}>
                          <Plus className="w-4 h-4 mr-2"/> Thêm dịch vụ...
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                          <CommandInput placeholder="Tìm dịch vụ..." />
                          <CommandList>
                            <CommandEmpty>Không có dịch vụ phù hợp.</CommandEmpty>
                            <CommandGroup>
                               {availableServices.map((service) => {
                                const isSelected = formData.services.some(s => s.service_id === service.id);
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
                                  {service.remainingQuantity && <Badge variant="secondary">Còn {service.remainingQuantity}</Badge>}
                                </CommandItem>
                               )})}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                </div>
              </div>

              {/* Selected Services List */}
              <div className="space-y-2">
                <Label>Dịch vụ đã chọn ({formData.services.length})</Label>
                <div className="space-y-2 p-3 bg-slate-50 rounded-lg max-h-48 overflow-y-auto">
                    {formData.services.length === 0 ? (
                        <p className="text-sm text-slate-500 text-center py-4">Chưa có dịch vụ nào được chọn</p>
                    ) : (
                        formData.services.map(service => (
                            <div key={service.service_id} className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${service.is_from_package ? 'bg-purple-100' : 'bg-emerald-100'}`}>
                                    {service.is_from_package ? <Package className="w-4 h-4 text-purple-600" /> : <Sparkles className="w-4 h-4 text-emerald-600" />}
                                  </div>
                                  <div>
                                    <p className="font-medium text-slate-900">{service.service_name}</p>
                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                      <span>Giá: {Number(service.price || 0).toLocaleString('vi-VN')}đ</span>
                                      {service.discount_percentage > 0 && (
                                        <span className="text-orange-600">(-{service.discount_percentage}%)</span>
                                      )}
                                      <span className="font-semibold text-emerald-600">
                                        = {Number(service.final_price || 0).toLocaleString('vi-VN')}đ
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveService(service.service_id)}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        ))
                    )}
                </div>
              </div>
            </div>
          )}
          
          <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="appointment_date">Ngày hẹn *</Label>
                <Input id="appointment_date" type="date" value={formData.appointment_date} onChange={(e) => setFormData(f => ({ ...f, appointment_date: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Tổng giá trị</Label>
                <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-900">Tổng cộng:</span>
                    <span className="text-xl font-bold text-emerald-600">
                      {Number(totalPrice || 0).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_time">Giờ bắt đầu *</Label>
                <Input id="start_time" type="time" value={formData.start_time} onChange={(e) => setFormData(f => ({ ...f, start_time: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_time">Giờ kết thúc *</Label>
                <Input id="end_time" type="time" value={formData.end_time} onChange={(e) => setFormData(f => ({ ...f, end_time: e.target.value }))} required />
              </div>
            </div>
          
            <div className="space-y-2">
              <Label htmlFor="notes">Ghi chú</Label>
              <Textarea id="notes" value={formData.notes} onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))} placeholder="Thêm ghi chú cho lịch hẹn..." />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>Hủy</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={isSubmitting}>
                {isSubmitting ? 'Đang lưu...' : <><Save className="w-4 h-4 mr-2" />{appointment ? 'Cập nhật' : 'Tạo lịch hẹn'}</>}
              </Button>
            </div>
          </form>
      </div>
    </div>
  );
}
