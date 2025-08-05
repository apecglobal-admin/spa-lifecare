
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { X, Save, PlusCircle, Trash2, ChevronsUpDown, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

export default function PackageForm({ package: editingPackage, services, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: editingPackage?.name || "",
    description: editingPackage?.description || "",
    price: editingPackage?.price !== undefined ? editingPackage.price : 0, // Set initial price from editingPackage, or 0
    services: editingPackage?.services || [],
    validity_days: editingPackage?.validity_days !== undefined ? editingPackage.validity_days : 365,
    is_active: editingPackage?.is_active !== undefined ? editingPackage.is_active : true,
    branch_id: editingPackage?.branch_id || "main-branch",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [calculatedPrice, setCalculatedPrice] = useState(0); // State for suggested price based on services
  const [openServicePicker, setOpenServicePicker] = useState(null); // To manage which picker is open

  // Tự động tính tổng giá và cập nhật
  useEffect(() => {
    const total = formData.services.reduce((sum, service) => {
      const serviceDetails = services.find(s => s.id === service.service_id);
      const servicePrice = serviceDetails?.price || 0;
      const quantity = Number(service.quantity) || 1;
      return sum + (servicePrice * quantity);
    }, 0);

    // Luôn cập nhật giá trị tính toán để hiển thị cho người dùng
    setCalculatedPrice(total);

    // Chỉ tự động cập nhật giá trị giá của gói KHI TẠO MỚI.
    // Khi chỉnh sửa, giá trị sẽ được người dùng nhập thủ công.
    if (!editingPackage) {
      setFormData(prev => ({ ...prev, price: total }));
    }
  }, [formData.services, services, editingPackage]);


  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addService = () => {
    setFormData(prev => ({
      ...prev,
      services: [...prev.services, { service_id: "", service_name: "", quantity: 1 }]
    }));
  };

  const updateService = (index, field, value) => {
    const newServices = [...formData.services];
    newServices[index] = { ...newServices[index], [field]: value };
    
    if (field === 'service_id') {
      const selectedService = services.find(s => s.id === value);
      if (selectedService) {
        newServices[index].service_name = selectedService.name;
      }
    }
    
    setFormData(prev => ({ ...prev, services: newServices }));
  };

  const removeService = (index) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const dataToSave = {
      ...formData,
      // Ensure price is a number, even if user clears it or types non-numeric.
      // If price is auto-calculated, it will be a number anyway.
      price: Number(formData.price) || 0,
      validity_days: Number(formData.validity_days) || 365,
      services: formData.services.map(s => ({
        ...s,
        quantity: Number(s.quantity) || 1,
      })),
    };

    try {
      await onSave(dataToSave);
    } catch (error) {
      console.error('Lỗi lưu gói dịch vụ:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">{editingPackage ? 'Sửa Gói dịch vụ' : 'Thêm Gói dịch vụ mới'}</h2>
            <Button variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Tên gói *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Nhập tên gói dịch vụ"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Mô tả</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Mô tả chi tiết về gói dịch vụ..."
                className="h-24"
              />
            </div>

            {/* Services */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Dịch vụ bao gồm trong gói</Label>
                <Button type="button" onClick={addService} size="sm" variant="outline">
                  <PlusCircle className="w-4 h-4 mr-1" />
                  Thêm dịch vụ
                </Button>
              </div>
              
              {formData.services.map((service, index) => {
                const serviceDetails = services.find(s => s.id === service.service_id);
                const servicePrice = serviceDetails?.price || 0;
                const quantity = Number(service.quantity) || 1;
                const totalServicePrice = servicePrice * quantity;
                
                return (
                  <div key={index} className="border border-slate-200 p-4 rounded-lg space-y-3">
                    <div className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Label className="text-sm">Dịch vụ</Label>
                        <Popover open={openServicePicker === index} onOpenChange={(isOpen) => setOpenServicePicker(isOpen ? index : null)}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={openServicePicker === index}
                              className="w-full justify-between font-normal"
                            >
                              {service.service_id
                                ? services.find((s) => s.id === service.service_id)?.name
                                : "Chọn dịch vụ..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                              <CommandInput placeholder="Tìm dịch vụ..." />
                              <CommandList>
                                <CommandEmpty>Không tìm thấy dịch vụ.</CommandEmpty>
                                <CommandGroup>
                                  {services.map((s) => (
                                    <CommandItem
                                      key={s.id}
                                      value={s.name}
                                      onSelect={() => {
                                        updateService(index, 'service_id', s.id);
                                        setOpenServicePicker(null);
                                      }}
                                    >
                                      <Check
                                        className={`mr-2 h-4 w-4 ${service.service_id === s.id ? "opacity-100" : "opacity-0"}`}
                                      />
                                      {s.name} - {s.price?.toLocaleString('vi-VN')}đ
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div className="w-24">
                        <Label className="text-sm">SL</Label>
                        <Input
                          type="number"
                          min="1"
                          value={service.quantity}
                          onChange={(e) => updateService(index, 'quantity', e.target.value)}
                          placeholder="1"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeService(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    {serviceDetails && (
                      <div className="text-sm text-slate-600 bg-slate-50 p-2 rounded">
                        <p>Đơn giá: {servicePrice.toLocaleString('vi-VN')}đ</p>
                        <p>Số lượng: {quantity}</p>
                        <p className="font-semibold text-emerald-600">
                          Tổng: {totalServicePrice.toLocaleString('vi-VN')}đ
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
              <p className="text-xs text-slate-500">
                * Số lượng là số lần thực hiện dịch vụ đó trong gói
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Tổng giá gói (VND)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="1000"
                  value={formData.price}
                  onChange={(e) => handleInputChange('price', e.target.value)}
                  className="font-semibold text-emerald-600"
                />
                <p className="text-xs text-slate-500">
                  {editingPackage 
                    ? `Giá gợi ý (theo dịch vụ): ${calculatedPrice.toLocaleString('vi-VN')}đ`
                    : `Giá tự động tính theo dịch vụ. Bạn có thể điều chỉnh.`
                  }
                  <br/>
                  <span className="font-semibold text-emerald-700">
                    Thành tiền: {(Number(formData.price) || 0).toLocaleString('vi-VN')}đ
                  </span>
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="validity_days">Hiệu lực (ngày)</Label>
                <Input
                  id="validity_days"
                  type="number"
                  min="1"
                  value={formData.validity_days}
                  onChange={(e) => handleInputChange('validity_days', e.target.value)}
                  placeholder="365"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(value) => handleInputChange('is_active', value)}
              />
              <Label htmlFor="is_active">Đang hoạt động</Label>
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
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>Đang lưu...</>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {editingPackage ? 'Cập nhật' : 'Tạo mới'}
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
