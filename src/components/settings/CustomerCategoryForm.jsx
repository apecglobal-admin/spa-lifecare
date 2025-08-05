import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { X, Save } from 'lucide-react';

export default function CustomerCategoryForm({ category, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    discount_percentage: 0,
    description: '',
    color: '#ffedd5' // default color
  });

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name || '',
        discount_percentage: category.discount_percentage || 0,
        description: category.description || '',
        color: category.color || '#ffedd5'
      });
    }
  }, [category]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const dataToSave = {
      ...formData,
      discount_percentage: Number(formData.discount_percentage) || 0
    };
    onSave(dataToSave);
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[60] p-4"
      onClick={onCancel}
    >
      <div 
        className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">{category ? 'Sửa Loại khách hàng' : 'Thêm Loại khách hàng mới'}</h2>
            <Button type="button" variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-5 h-5" />
            </Button>
          </div>
          
          <div className="space-y-6">
            <div>
              <Label htmlFor="name">Tên loại khách hàng</Label>
              <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
            </div>
            <div>
              <Label htmlFor="discount_percentage">Chiết khấu (%)</Label>
              <Input id="discount_percentage" name="discount_percentage" type="number" value={formData.discount_percentage} onChange={handleChange} />
            </div>
             <div>
              <Label htmlFor="color">Màu sắc hiển thị</Label>
              <div className="flex items-center gap-3">
                 <Input id="color" name="color" type="color" value={formData.color} onChange={handleChange} className="p-1 h-10 w-14 block" />
                 <span style={{ backgroundColor: formData.color }} className="px-3 py-1 text-sm rounded-full border">
                    {formData.name || "Tên loại"}
                 </span>
              </div>
            </div>
            <div>
              <Label htmlFor="description">Mô tả</Label>
              <Textarea id="description" name="description" value={formData.description} onChange={handleChange} />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8">
            <Button type="button" variant="outline" onClick={onCancel}>Hủy</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
              <Save className="w-4 h-4 mr-2" />
              Lưu
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}