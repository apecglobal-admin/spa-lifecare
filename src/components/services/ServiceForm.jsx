
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { X, Save } from "lucide-react";
import { ServiceCategory } from '@/api/entities';

export default function ServiceForm({ service, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: service?.name || "",
    description: service?.description || "",
    price: service?.price !== undefined ? service.price : "", // Changed to empty string if undefined for better UX in input
    duration: service?.duration !== undefined ? service.duration : "", // Changed to empty string if undefined for better UX in input
    category: service?.category || "",
    is_active: service?.is_active !== undefined ? service.is_active : true,
    branch_id: service?.branch_id || "main-branch",
  });

  const [categories, setCategories] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  // Load categories on component mount
  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setIsLoadingCategories(true);
      const categoriesData = await ServiceCategory.list();
      // Filter only active categories and sort by name
      const activeCategories = categoriesData
        .filter(cat => cat.is_active)
        .sort((a, b) => a.name.localeCompare(b.name));
      setCategories(activeCategories);
      
      // If creating new service and no category set, use first available category
      if (!service && activeCategories.length > 0 && !formData.category) {
        setFormData(prev => ({
          ...prev,
          category: activeCategories[0].name.toLowerCase().replace(/\s+/g, '_')
        }));
      }
    } catch (error) {
      console.error('Lỗi tải danh mục:', error);
      // Fallback to hardcoded categories if API fails
      setCategories([
        { id: 'facial', name: 'Chăm sóc da', is_active: true },
        { id: 'massage', name: 'Massage', is_active: true },
        { id: 'body_treatment', name: 'Chăm sóc cơ thể', is_active: true },
        { id: 'medical', name: 'Y tế', is_active: true },
        { id: 'consultation', name: 'Tư vấn', is_active: true },
        { id: 'other', name: 'Khác', is_active: true }
      ]);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Convert price and duration to numbers, providing default values for invalid or empty inputs
    const dataToSave = {
        ...formData,
        price: Number(formData.price) || 0, // Convert to number, default to 0 if invalid/empty
        duration: Number(formData.duration) || 60, // Convert to number, default to 60 if invalid/empty
    };

    try {
      await onSave(dataToSave);
    } catch (error) {
      console.error('Lỗi lưu dịch vụ:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper function to generate category value from name
  const getCategoryValue = (categoryName) => {
    return categoryName.toLowerCase()
      .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, 'a')
      .replace(/[èéẹẻẽêềếệểễ]/g, 'e')
      .replace(/[ìíịỉĩ]/g, 'i')
      .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, 'o')
      .replace(/[ùúụủũưừứựửữ]/g, 'u')
      .replace(/[ỳýỵỷỹ]/g, 'y')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">{service ? 'Sửa Dịch vụ' : 'Thêm Dịch vụ mới'}</h2>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Tên dịch vụ *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="Nhập tên dịch vụ"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Mô tả</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Mô tả chi tiết về dịch vụ..."
              className="h-24"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Giá (VND) *</Label>
              <Input
                id="price"
                type="number"
                min="0"
                step="1000"
                value={formData.price}
                onChange={(e) => handleInputChange('price', e.target.value)} // Store as string; convert to number on submit
                placeholder="100000"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Thời gian (phút) *</Label>
              <Input
                id="duration"
                type="number"
                min="1"
                value={formData.duration}
                onChange={(e) => handleInputChange('duration', e.target.value)} // Store as string; convert to number on submit
                placeholder="60"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Danh mục</Label>
            {isLoadingCategories ? (
              <div className="h-10 bg-slate-100 rounded animate-pulse"></div>
            ) : (
              <Select
                value={formData.category}
                onValueChange={(value) => handleInputChange('category', value)}
                disabled={categories.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn danh mục" />
                </SelectTrigger>
                <SelectContent className="z-[60]">
                  {categories.length === 0 ? (
                    <SelectItem value="other" disabled>Không có danh mục nào</SelectItem>
                  ) : (
                    categories.map((category) => (
                      <SelectItem 
                        key={category.id} 
                        value={getCategoryValue(category.name)}
                      >
                        <div className="flex items-center gap-2">
                          {category.color && (
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: category.color }}
                            ></div>
                          )}
                          {category.name}
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            )}
            {categories.length === 0 && !isLoadingCategories && (
              <p className="text-sm text-slate-500">
                Chưa có danh mục nào. Vui lòng tạo danh mục trước khi thêm dịch vụ.
              </p>
            )}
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
              disabled={isSubmitting || (categories.length === 0 && !isLoadingCategories)}
            >
              {isSubmitting ? (
                <>Đang lưu...</>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {service ? 'Cập nhật' : 'Tạo mới'}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
