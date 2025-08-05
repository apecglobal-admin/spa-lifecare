
import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { X, Save, Plus, Minus, Package, CreditCard, User, Calendar, Percent, Briefcase, ChevronsUpDown, Check } from "lucide-react";
import { Customer } from "@/api/entities";
import { CustomerCategory } from "@/api/entities";
import { format } from "date-fns";
import { useAuth } from "../auth/AuthProvider";
import { useBranch } from "../branch/BranchContext";

export default function CustomerPackageForm({ package: editingPackage, customers, packages, employees = [], onSave, onCancel }) {
  const { user } = useAuth();
  const { selectedBranch } = useBranch(); 

  // Debug logs để kiểm tra data
  console.log('CustomerPackageForm Props:', {
    customersCount: customers?.length || 0,
    packagesCount: packages?.length || 0,
    employeesCount: employees?.length || 0,
    customers: customers,
    packages: packages,
    employees: employees
  });

  const [formData, setFormData] = useState({
    customer_id: editingPackage?.customer_id || "",
    package_id: editingPackage?.package_id || "",
    purchase_date: editingPackage?.purchase_date || new Date().toISOString().split('T')[0],
    expiry_date: editingPackage?.expiry_date || "",
    sales_employee_id: editingPackage?.sales_employee_id || "",
    sales_commission_rate: editingPackage?.sales_commission_rate || 0,
  });

  const [packageDetails, setPackageDetails] = useState(null); // Renamed from selectedPackage
  const [customerDiscount, setCustomerDiscount] = useState(0);
  const [finalPrice, setFinalPrice] = useState(0);
  const [paymentType, setPaymentType] = useState("full");
  const [paymentMethods, setPaymentMethods] = useState([{ method: "cash", amount: "" }]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openCustomerPicker, setOpenCustomerPicker] = useState(false);
  const [openPackagePicker, setOpenPackagePicker] = useState(false);

  // Fetch customer discount when customer changes
  useEffect(() => {
    if (formData.customer_id) {
      const fetchCustomerDiscount = async () => {
        try {
          const customerData = await Customer.get(formData.customer_id);
          if (customerData && customerData.customer_category_id) {
            const category = await CustomerCategory.get(customerData.customer_category_id);
            setCustomerDiscount(category?.discount_percentage || 0);
          } else {
            setCustomerDiscount(0);
          }
        } catch (error) {
          console.error("Error fetching customer discount:", error);
          setCustomerDiscount(0);
        }
      };
      fetchCustomerDiscount();
    } else {
      setCustomerDiscount(0);
    }
  }, [formData.customer_id]);

  // Effect to calculate package details and final price
  useEffect(() => {
    if (formData.package_id) {
      const pkg = packages.find(p => p.id === formData.package_id);

      if (pkg) {
        const discountedPrice = Math.round(pkg.price * (1 - (customerDiscount / 100)));
        setFinalPrice(discountedPrice);
        setPackageDetails({ ...pkg, finalPrice: discountedPrice }); // Set packageDetails

        if (!editingPackage) { // Only auto-set expiry_date if not editing an existing package
          const purchaseDate = new Date(formData.purchase_date);
          const expiryDate = new Date(purchaseDate);
          expiryDate.setDate(purchaseDate.getDate() + (pkg.validity_days || 365));

          setFormData(prev => ({
            ...prev,
            expiry_date: expiryDate.toISOString().split('T')[0]
          }));

          if (paymentType === "full") {
            setPaymentMethods([{ method: "cash", amount: discountedPrice }]);
          } else {
            setPaymentMethods([{ method: "cash", amount: "" }]);
          }
        }
      } else {
        setPackageDetails(null);
        setFinalPrice(0);
      }
    } else {
      setPackageDetails(null);
      setFinalPrice(0);
    }
  }, [formData.package_id, packages, formData.purchase_date, editingPackage, customerDiscount, paymentType]);

  // Update payment amounts when payment type or final price changes
  useEffect(() => {
    if (packageDetails && finalPrice !== 0) { // Use packageDetails
      if (paymentType === "full") {
        setPaymentMethods([{ method: "cash", amount: finalPrice }]);
      } else if (paymentType === "half") {
        const halfAmount = Math.round(finalPrice / 2);
        setPaymentMethods([
          { method: "cash", amount: halfAmount }
        ]);
      } else if (paymentType === "partial") {
        setPaymentMethods([{ method: "cash", amount: "" }]);
      }
    }
  }, [paymentType, packageDetails, finalPrice]); // Use packageDetails

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePaymentMethodChange = (index, field, value) => {
    const newMethods = [...paymentMethods];
    newMethods[index] = { ...newMethods[index], [field]: value };
    setPaymentMethods(newMethods);
  };

  const addPaymentMethod = () => {
    if (paymentMethods.length < 3) {
      setPaymentMethods([...paymentMethods, { method: "cash", amount: "" }]);
    }
  };

  const removePaymentMethod = (index) => {
    if (paymentMethods.length > 1) {
      setPaymentMethods(paymentMethods.filter((_, i) => i !== index));
    }
  };

  const getTotalPaymentAmount = () => {
    return paymentMethods.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!packageDetails) return; // Use packageDetails

    setIsSubmitting(true);

    const totalPaid = getTotalPaymentAmount();
    const amountRemaining = finalPrice - totalPaid;

    let paymentStatus = "partial";
    if (amountRemaining <= 0) {
      paymentStatus = "paid";
    } else if (totalPaid === 0) {
      paymentStatus = "pending";
    }

    const paymentHistory = paymentMethods
      .filter(p => Number(p.amount) > 0)
      .map(p => ({
        payment_date: new Date().toISOString().split('T')[0],
        amount: Number(p.amount),
        payment_method: p.method,
        notes: `Thanh toán khi mua gói`,
        employee_name: user?.full_name || 'Nhân viên'
      }));

    const salesEmployee = employees.find(emp => emp.id === formData.sales_employee_id);
    const salesCommissionRate = Number(formData.sales_commission_rate) || 0;
    const salesCommissionAmount = salesCommissionRate > 0 ? Math.round(finalPrice * (salesCommissionRate / 100)) : 0;

    const packageData = {
      customer_id: formData.customer_id,
      customer_name: customers.find(c => c.id === formData.customer_id)?.name || "",
      package_id: packageDetails.id, // Use packageDetails
      package_name: packageDetails.name, // Use packageDetails
      purchase_date: formData.purchase_date,
      expiry_date: formData.expiry_date,
      total_price: finalPrice,
      amount_paid: totalPaid,
      amount_remaining: Math.max(0, amountRemaining),
      payment_status: paymentStatus,
      payment_history: paymentHistory,
      services_remaining: packageDetails.services.map(service => ({ // Use packageDetails
        service_id: service.service_id,
        service_name: service.service_name,
        total_quantity: service.quantity,
        remaining_quantity: service.quantity
      })),
      status: "active",
      usage_history: [],
      sales_employee_id: formData.sales_employee_id,
      sales_employee_name: salesEmployee?.name || "",
      sales_commission_rate: salesCommissionRate,
      sales_commission_amount: salesCommissionAmount
    };

    try {
      await onSave(packageData);
    } catch (error) {
      console.error("Error saving package:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[100] p-4"
      onClick={onCancel}
    >
      <div 
        className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">
              {editingPackage ? 'Sửa Gói đã bán' : 'Bán gói dịch vụ mới'}
            </h2>
            <Button variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="customer_id" className="flex items-center gap-2">
                <User className="w-4 h-4" /> Khách hàng *
              </Label>
              <Popover open={openCustomerPicker} onOpenChange={setOpenCustomerPicker}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openCustomerPicker}
                    className="w-full justify-between font-normal"
                    disabled={!!editingPackage}
                  >
                    {formData.customer_id
                      ? customers?.find((c) => c.id === formData.customer_id)?.name || "Không tìm thấy khách hàng"
                      : "Chọn khách hàng..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" style={{ zIndex: 9999 }}>
                  <Command>
                    <CommandInput placeholder="Tìm khách hàng..." />
                    <CommandList>
                      <CommandEmpty>
                        {!customers || customers.length === 0 ? "Chưa có khách hàng nào" : "Không tìm thấy khách hàng."}
                      </CommandEmpty>
                      <CommandGroup>
                        {(customers || []).map((c) => (
                          <CommandItem
                            key={c.id}
                            value={`${c.name} - ${c.phone}`}
                            onSelect={() => {
                              handleInputChange('customer_id', c.id);
                              setOpenCustomerPicker(false);
                            }}
                          >
                            <Check
                              className={`mr-2 h-4 w-4 ${formData.customer_id === c.id ? "opacity-100" : "opacity-0"}`}
                            />
                            {c.name} - {c.phone}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="package_id" className="flex items-center gap-2">
                <Package className="w-4 h-4" /> Gói dịch vụ *
              </Label>
              <Popover open={openPackagePicker} onOpenChange={setOpenPackagePicker}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openPackagePicker}
                    className="w-full justify-between font-normal"
                    disabled={!!editingPackage}
                  >
                    {formData.package_id
                      ? packages?.find((p) => p.id === formData.package_id)?.name || "Không tìm thấy gói"
                      : "Chọn gói dịch vụ..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" style={{ zIndex: 9999 }}>
                  <Command>
                    <CommandInput placeholder="Tìm gói dịch vụ..." />
                    <CommandList>
                      <CommandEmpty>
                        {!packages || packages.length === 0 ? "Chưa có gói dịch vụ nào" : "Không tìm thấy gói."}
                      </CommandEmpty>
                      <CommandGroup>
                        {(packages || []).map((p) => (
                          <CommandItem
                            key={p.id}
                            value={`${p.name} - ${p.price?.toLocaleString('vi-VN')}đ`}
                            onSelect={() => {
                              handleInputChange('package_id', p.id);
                              setOpenPackagePicker(false);
                            }}
                          >
                            <Check
                              className={`mr-2 h-4 w-4 ${formData.package_id === p.id ? "opacity-100" : "opacity-0"}`}
                            />
                            {p.name} - {p.price?.toLocaleString('vi-VN')}đ
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Sales Employee and Commission */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Percent className="w-5 h-5 text-purple-600" />
                  Hoa hồng bán gói
                </CardTitle>
              </CardHeader>
              <CardContent className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sales_employee_id">Nhân viên chốt gói</Label>
                  <Select
                    value={formData.sales_employee_id}
                    onValueChange={(value) => handleInputChange('sales_employee_id', value)}
                    disabled={!!editingPackage}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn nhân viên" />
                    </SelectTrigger>
                    <SelectContent style={{ zIndex: 9999 }}>
                      <SelectItem value={null}>Không có</SelectItem>
                      {(employees || []).map(employee => (
                        <SelectItem key={employee.id} value={employee.id}>
                          {employee.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sales_commission_rate">Tỷ lệ hoa hồng (%)</Label>
                  <Input
                    id="sales_commission_rate"
                    type="number"
                    min="0"
                    max="100"
                    value={formData.sales_commission_rate}
                    onChange={(e) => handleInputChange('sales_commission_rate', e.target.value)}
                    placeholder="VD: 5"
                    disabled={!formData.sales_employee_id || !!editingPackage}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Dates */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="purchase_date">Ngày mua *</Label>
                <Input
                  id="purchase_date"
                  type="date"
                  value={formData.purchase_date}
                  onChange={(e) => handleInputChange('purchase_date', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expiry_date">Ngày hết hạn *</Label>
                <Input
                  id="expiry_date"
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => handleInputChange('expiry_date', e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Package Details */}
            {packageDetails && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Package className="w-5 h-5 text-emerald-600" />
                    Chi tiết gói
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {packageDetails.services?.map(s => (
                      <li key={s.service_id} className="flex justify-between">
                        <span>{s.service_name}</span>
                        <span className="font-medium">{s.quantity} buổi</span>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t my-4"></div>
                  <div className="space-y-2 text-right">
                    <p className="text-sm text-slate-500">Giá gốc: {(packageDetails.price || 0).toLocaleString('vi-VN')}đ</p>
                    {customerDiscount > 0 && (
                      <p className="text-sm text-blue-600 font-medium flex items-center justify-end gap-1">
                          <Percent className="w-3 h-3"/> Chiết khấu {customerDiscount}%: -{(packageDetails.price - finalPrice).toLocaleString('vi-VN')}đ
                      </p>
                    )}
                    <p className="text-lg font-bold text-emerald-700">Thành tiền: {finalPrice.toLocaleString('vi-VN')}đ</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Payment Options */}
            {packageDetails && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-blue-600" />
                    Hình thức thanh toán
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Payment Type Selection */}
                  <div className="space-y-3">
                    <Label>Loại thanh toán</Label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <Button
                        type="button"
                        variant={paymentType === "full" ? "default" : "outline"}
                        onClick={() => setPaymentType("full")}
                        className="justify-start"
                        disabled={!!editingPackage}
                      >
                        Thanh toán toàn bộ
                      </Button>
                      <Button
                        type="button"
                        variant={paymentType === "half" ? "default" : "outline"}
                        onClick={() => setPaymentType("half")}
                        className="justify-start"
                        disabled={!!editingPackage}
                      >
                        Thanh toán 1/2
                      </Button>
                      <Button
                        type="button"
                        variant={paymentType === "partial" ? "default" : "outline"}
                        onClick={() => setPaymentType("partial")}
                        className="justify-start"
                        disabled={!!editingPackage}
                      >
                        Thanh toán 1 phần
                      </Button>
                    </div>
                  </div>

                  {/* Payment Methods */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label>Phương thức thanh toán</Label>
                      {paymentMethods.length < 3 && !editingPackage && (
                        <Button type="button" variant="outline" size="sm" onClick={addPaymentMethod}>
                          <Plus className="w-4 h-4 mr-1" />
                          Thêm
                        </Button>
                      )}
                    </div>

                    {paymentMethods.map((payment, index) => (
                      <div key={index} className="flex gap-3 items-center bg-slate-50 p-3 rounded-lg">
                        <Select
                          value={payment.method}
                          onValueChange={(value) => handlePaymentMethodChange(index, 'method', value)}
                          disabled={!!editingPackage}
                        >
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cash">Tiền mặt</SelectItem>
                            <SelectItem value="card">Thẻ</SelectItem>
                            <SelectItem value="bank_transfer">Chuyển khoản</SelectItem>
                            <SelectItem value="online">Online</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          min="0"
                          value={payment.amount}
                          onChange={(e) => handlePaymentMethodChange(index, 'amount', e.target.value)}
                          placeholder="Số tiền"
                          className="flex-1"
                          disabled={!!editingPackage}
                        />
                        {paymentMethods.length > 1 && !editingPackage && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => removePaymentMethod(index)}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Payment Summary */}
                  <div className="bg-emerald-50 p-4 rounded-lg space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Tổng giá gói:</span>
                      <span className="font-bold">
                        {(finalPrice || 0).toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Tổng thanh toán:</span>
                      <span className="font-bold text-emerald-600">
                        {getTotalPaymentAmount().toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Còn lại:</span>
                      <span className={`font-bold ${
                        (finalPrice - getTotalPaymentAmount()) > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {Math.max(0, finalPrice - getTotalPaymentAmount()).toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Submit Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
                Hủy
              </Button>
              <Button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={isSubmitting || !formData.customer_id || !formData.package_id}
              >
                {isSubmitting ? 'Đang lưu...' : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Lưu gói dịch vụ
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
