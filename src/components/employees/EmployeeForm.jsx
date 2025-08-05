
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { X, Save, PlusCircle, Trash2 } from "lucide-react";
import { formatTime, convertTo12h, convertTo24h } from "../utils/timeFormat";
import { useSystemSettings } from "../shared/SystemSettingsContext";

export default function EmployeeForm({ employee, onSave, onCancel }) {
  const { settings } = useSystemSettings();
  const timeFormat = settings?.time_format || '24h';
  
  const [formData, setFormData] = useState({
    name: employee?.name || "",
    email: employee?.email || "",
    phone: employee?.phone || "",
    position: employee?.position || "",
    specialties: employee?.specialties || [],
    work_schedule: employee?.work_schedule || {
      monday: { start: "09:00", end: "17:00" },
      tuesday: { start: "09:00", end: "17:00" },
      wednesday: { start: "09:00", end: "17:00" },
      thursday: { start: "09:00", end: "17:00" },
      friday: { start: "09:00", end: "17:00" },
      saturday: { start: "", end: "" },
      sunday: { start: "", end: "" }
    },
    is_active: employee?.is_active !== undefined ? employee.is_active : true,
    branch_id: employee?.branch_id || "main-branch"
  });

  const [newSpecialty, setNewSpecialty] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (employee) {
        setFormData({
            name: employee.name || "",
            email: employee.email || "",
            phone: employee.phone || "",
            position: employee.position || "",
            specialties: employee.specialties || [],
            work_schedule: employee.work_schedule || {
              monday: { start: "09:00", end: "17:00" },
              tuesday: { start: "09:00", end: "17:00" },
              wednesday: { start: "09:00", end: "17:00" },
              thursday: { start: "09:00", end: "17:00" },
              friday: { start: "09:00", end: "17:00" },
              saturday: { start: "", end: "" },
              sunday: { start: "", end: "" }
            },
            is_active: employee.is_active !== undefined ? employee.is_active : true,
            branch_id: employee.branch_id || "main-branch"
        });
    }
  }, [employee]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleScheduleChange = (day, field, value) => {
    let processedValue = value;
    if (timeFormat === '12h' && (field === 'start' || field === 'end')) {
      processedValue = convertTo24h(value);
    }
    
    setFormData(prev => ({
      ...prev,
      work_schedule: {
        ...prev.work_schedule,
        [day]: {
          ...(prev.work_schedule?.[day] || {}),
          [field]: processedValue
        }
      }
    }));
  };

  const addSpecialty = () => {
    if (newSpecialty.trim() && !formData.specialties.includes(newSpecialty.trim())) {
      setFormData(prev => ({
        ...prev,
        specialties: [...prev.specialties, newSpecialty.trim()]
      }));
      setNewSpecialty("");
    }
  };

  const removeSpecialty = (specialty) => {
    setFormData(prev => ({
      ...prev,
      specialties: prev.specialties.filter(s => s !== specialty)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Process formData before saving
    const dataToSave = {
      ...formData,
    };

    try {
      await onSave(dataToSave);
    } catch (error) {
      console.error('Lỗi lưu thông tin nhân viên:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const daysOfWeek = [
    { key: 'monday', label: 'Thứ 2' },
    { key: 'tuesday', label: 'Thứ 3' },
    { key: 'wednesday', label: 'Thứ 4' },
    { key: 'thursday', label: 'Thứ 5' },
    { key: 'friday', label: 'Thứ 6' },
    { key: 'saturday', label: 'Thứ 7' },
    { key: 'sunday', label: 'Chủ nhật' }
  ];

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[60] p-4"
      onClick={onCancel}
    >
      <div 
        className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">{employee ? 'Sửa thông tin Nhân viên' : 'Thêm Nhân viên mới'}</h2>
            <Button variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Họ và Tên *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Nhập họ và tên"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="position">Vị trí *</Label>
              <Input
                id="position"
                value={formData.position}
                onChange={(e) => handleInputChange('position', e.target.value)}
                placeholder="Nhập vị trí công việc"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              placeholder="Nhập địa chỉ email"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="phone">Số điện thoại</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              placeholder="Nhập số điện thoại"
            />
          </div>

          <div className="space-y-4">
            <Label>Chuyên môn</Label>
            <div className="flex gap-2">
              <Input
                value={newSpecialty}
                onChange={(e) => setNewSpecialty(e.target.value)}
                placeholder="Thêm chuyên môn..."
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSpecialty())}
              />
              <Button type="button" onClick={addSpecialty} variant="outline">
                <PlusCircle className="w-4 h-4" />
              </Button>
            </div>
            {formData.specialties.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.specialties.map((specialty, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="cursor-pointer hover:bg-red-100 pr-2"
                    onClick={() => removeSpecialty(specialty)}
                  >
                    {specialty} <Trash2 className="w-3 h-3 ml-1" />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <Label>Lịch làm việc</Label>
            <div className="grid gap-3">
              {daysOfWeek.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-4">
                  <div className="w-20 text-sm font-medium">{label}</div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={timeFormat === '12h' ? convertTo12h(formData.work_schedule[key]?.start || "") : (formData.work_schedule[key]?.start || "")}
                      onChange={(e) => handleScheduleChange(key, 'start', e.target.value)}
                      className="w-32"
                    />
                    <span className="text-slate-500">đến</span>
                    <Input
                      type="time"
                      value={timeFormat === '12h' ? convertTo12h(formData.work_schedule[key]?.end || "") : (formData.work_schedule[key]?.end || "")}
                      onChange={(e) => handleScheduleChange(key, 'end', e.target.value)}
                      className="w-32"
                    />
                    {timeFormat === '12h' && formData.work_schedule[key]?.start && formData.work_schedule[key]?.end && (
                      <span className="text-xs text-slate-500 ml-2">
                        ({formatTime(formData.work_schedule[key].start)} - {formatTime(formData.work_schedule[key].end)})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(value) => handleInputChange('is_active', value)}
            />
            <Label htmlFor="is_active">Đang làm việc</Label>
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
                  {employee ? 'Cập nhật' : 'Tạo mới'}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
