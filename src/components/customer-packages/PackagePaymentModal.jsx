
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Save, CreditCard, Calculator } from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { CustomerPackage } from "@/api/entities";
import { useAlert } from '../shared/AlertContext';

export default function PackagePaymentModal({ customerPackage, isOpen, onClose, onPaymentComplete }) {
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!customerPackage) return null;

  const remainingAmount = customerPackage.amount_remaining || 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const paymentAmountNum = Number(paymentAmount) || 0;
      
      if (paymentAmountNum <= 0) {
        showAlert({ title: "Thông báo", message: "Vui lòng nhập số tiền thanh toán hợp lệ", type: 'warning' });
        setIsSubmitting(false);
        return;
      }

      if (paymentAmountNum > remainingAmount) {
        showAlert({ title: "Thông báo", message: "Số tiền thanh toán không thể lớn hơn số tiền còn lại", type: 'warning' });
        setIsSubmitting(false);
        return;
      }

      // Create new payment record
      const newPayment = {
        payment_date: new Date().toISOString().split('T')[0],
        amount: paymentAmountNum,
        payment_method: paymentMethod,
        notes: notes || `Thanh toán bổ sung`,
        employee_name: user?.full_name || 'Nhân viên'
      };

      // Prepare payload with only the fields to be updated
      const updatedPaymentHistory = [...(customerPackage.payment_history || []), newPayment];
      const newAmountPaid = (customerPackage.amount_paid || 0) + paymentAmountNum;
      const newAmountRemaining = Math.max(0, (customerPackage.total_price || 0) - newAmountPaid);
      
      let newPaymentStatus = "partial";
      if (newAmountRemaining === 0) {
        newPaymentStatus = "paid";
      } else if (newAmountPaid === 0) {
        newPaymentStatus = "pending";
      }

      const updatePayload = {
        amount_paid: newAmountPaid,
        amount_remaining: newAmountRemaining,
        payment_status: newPaymentStatus,
        payment_history: updatedPaymentHistory
      };

      await CustomerPackage.update(customerPackage.id, updatePayload);
      
      showAlert({ title: "Thành công", message: "Đã cập nhật thanh toán thành công!", type: 'success' });
      onPaymentComplete();
      onClose();
      
      // Reset form
      setPaymentAmount("");
      setPaymentMethod("cash");
      setNotes("");
      
    } catch (error) {
      console.error('Lỗi thanh toán bổ sung:', error);
      showAlert({ title: "Lỗi", message: "Đã xảy ra lỗi khi xử lý thanh toán. Vui lòng thử lại.", type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPaymentMethodLabel = (method) => {
    const labels = {
      cash: "Tiền mặt",
      card: "Thẻ",
      bank_transfer: "Chuyển khoản",
      online: "Online"
    };
    return labels[method] || method;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md z-[70]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            Thanh toán bổ sung
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Package Info */}
          <Card className="bg-slate-50">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">Gói:</span>
                <span>{customerPackage.package_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Khách hàng:</span>
                <span>{customerPackage.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Tổng giá:</span>
                <span className="font-bold">
                  {(customerPackage.total_price || 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Đã thanh toán:</span>
                <span className="text-emerald-600 font-semibold">
                  {(customerPackage.amount_paid || 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="font-medium">Còn lại:</span>
                <span className="text-red-600 font-bold">
                  {remainingAmount.toLocaleString('vi-VN')}đ
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Payment Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="payment_amount">Số tiền thanh toán *</Label>
              <Input
                id="payment_amount"
                type="number"
                min="1"
                max={remainingAmount}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="Nhập số tiền"
                required
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPaymentAmount(Math.round(remainingAmount / 2).toString())}
                >
                  1/2 ({Math.round(remainingAmount / 2).toLocaleString('vi-VN')}đ)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPaymentAmount(remainingAmount.toString())}
                >
                  Toàn bộ ({remainingAmount.toLocaleString('vi-VN')}đ)
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment_method">Phương thức thanh toán *</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Tiền mặt</SelectItem>
                  <SelectItem value="card">Thẻ</SelectItem>
                  <SelectItem value="bank_transfer">Chuyển khoản</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Ghi chú</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ghi chú về thanh toán..."
                rows={2}
              />
            </div>

            {/* Summary */}
            {paymentAmount && (
              <div className="bg-emerald-50 p-3 rounded-lg space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Thanh toán:</span>
                  <span className="font-semibold">
                    {Number(paymentAmount).toLocaleString('vi-VN')}đ
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Còn lại sau thanh toán:</span>
                  <span className="font-semibold">
                    {Math.max(0, remainingAmount - Number(paymentAmount)).toLocaleString('vi-VN')}đ
                  </span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                Hủy
              </Button>
              <Button 
                type="submit" 
                className="bg-emerald-600 hover:bg-emerald-700" 
                disabled={isSubmitting || !paymentAmount}
              >
                {isSubmitting ? 'Đang xử lý...' : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Xác nhận thanh toán
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
