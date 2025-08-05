
import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Package, User, Calendar, History, Phone, Mail, MapPin, X, CreditCard, Save, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { PermissionGuard } from "../auth/PermissionGuard";
import { ScrollArea } from "@/components/ui/scroll-area";
import PackagePaymentModal from "./PackagePaymentModal";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "../auth/AuthProvider";
import { useAlert } from "../shared/AlertContext";

const getStatusColor = (status) => {
  const colors = {
    active: 'bg-emerald-100 text-emerald-800',
    completed: 'bg-blue-100 text-blue-800',
    expired: 'bg-red-100 text-red-800'
  };
  return colors[status] || 'bg-slate-100 text-slate-800';
};

const getStatusName = (status) => {
  const names = {
    active: 'Đang sử dụng',
    completed: 'Đã hoàn thành',
    expired: 'Hết hạn'
  };
  return names[status] || status;
};

export default function CustomerPackageDetailModal({ customer, isOpen, onClose, onEditPackage, onDeletePackages }) {
  const [selectedPackageForPayment, setSelectedPackageForPayment] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const { lifeCareUser } = useAuth();
  const { showAlert } = useAlert();

  // New states for editing service quantity
  const [editingService, setEditingService] = useState(null);
  const [newQuantity, setNewQuantity] = useState('');

  // New states for bulk delete
  const [selectedPackageIds, setSelectedPackageIds] = useState([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // New states for deleting service from package
  const [deletingServiceInfo, setDeletingServiceInfo] = useState(null);
  const [showDeleteServiceConfirm, setShowDeleteServiceConfirm] = useState(false);

  const isSuperAdmin = lifeCareUser?.isSuperAdmin;

  const handlePaymentComplete = () => {
    setShowPaymentModal(false);
    setSelectedPackageForPayment(null);
    window.location.reload();
  };

  // New function to handle editing service quantity
  const handleEditServiceQuantity = (pkg, service) => {
    setEditingService({
      packageId: pkg.id,
      serviceId: service.service_id,
      currentQuantity: service.remaining_quantity,
      serviceName: service.service_name
    });
    setNewQuantity(service.remaining_quantity.toString());
  };

  // New function to save the updated service quantity
  const handleSaveServiceQuantity = async () => {
    if (!editingService) return;

    const newQty = Number(newQuantity);
    if (isNaN(newQty) || newQty < 0) {
      alert('Vui lòng nhập số lượng hợp lệ (>= 0)');
      return;
    }

    try {
      const pkgToUpdate = customer.packages.find(p => p.id === editingService.packageId);
      if (!pkgToUpdate) {
        console.error('Package not found for editing:', editingService.packageId);
        return;
      }

      const updatedPkg = JSON.parse(JSON.stringify(pkgToUpdate));
      const serviceIndex = updatedPkg.services_remaining.findIndex(s => s.service_id === editingService.serviceId);
      
      if (serviceIndex !== -1) {
        updatedPkg.services_remaining[serviceIndex] = {
          ...updatedPkg.services_remaining[serviceIndex],
          remaining_quantity: newQty
        };

        const totalRemainingInPackage = updatedPkg.services_remaining.reduce((sum, s) => sum + s.remaining_quantity, 0);
        
        if (totalRemainingInPackage === 0 && updatedPkg.status !== 'completed') {
          updatedPkg.status = 'completed';
        } else if (totalRemainingInPackage > 0 && updatedPkg.status === 'completed') {
          updatedPkg.status = 'active';
        }

        await onEditPackage({ 
          ...updatedPkg,
          action: 'update_service_quantity',
          updated_service: {
            service_id: editingService.serviceId,
            new_quantity: newQty,
            old_quantity: editingService.currentQuantity
          }
        });

        setEditingService(null);
        setNewQuantity('');
        window.location.reload();
      } else {
        console.error('Service not found in package for editing:', editingService.serviceId);
      }
    } catch (error) {
      console.error('Lỗi cập nhật số lượng dịch vụ:', error);
      alert('Có lỗi xảy ra khi cập nhật số lượng dịch vụ');
    }
  };

  const getPaymentStatusBadge = (paymentStatus) => {
    const statusConfig = {
      paid: { color: 'bg-green-100 text-green-800', label: 'Đã thanh toán đủ' },
      partial: { color: 'bg-yellow-100 text-yellow-800', label: 'Thanh toán 1 phần' },
      pending: { color: 'bg-red-100 text-red-800', label: 'Chưa thanh toán' }
    };
    const config = statusConfig[paymentStatus] || statusConfig.pending;
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  // New functions for bulk/single delete
  const handleSelectPackage = (packageId, checked) => {
    if (checked) {
      setSelectedPackageIds(prev => [...prev, packageId]);
    } else {
      setSelectedPackageIds(prev => prev.filter(id => id !== packageId));
    }
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedPackageIds(customer.packages?.map(pkg => pkg.id) || []);
    } else {
      setSelectedPackageIds([]);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedPackageIds.length === 0) {
      showAlert({ 
        title: "Thông báo", 
        message: "Vui lòng chọn ít nhất một gói để xóa.", 
        type: "warning" 
      });
      return;
    }
    setShowDeleteConfirm(true);
  };
  
  const handleDeleteSinglePackage = (packageId) => {
    setSelectedPackageIds([packageId]);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await onDeletePackages(selectedPackageIds);
      setSelectedPackageIds([]);
      setShowDeleteConfirm(false);
      showAlert({ 
        title: "Thành công", 
        message: `Đã xóa ${selectedPackageIds.length} gói thành công!`, 
        type: "success" 
      });
      onClose();
    } catch (error) {
      console.error('Lỗi xóa gói:', error);
      showAlert({ 
        title: "Lỗi", 
        message: "Có lỗi xảy ra khi xóa gói. Vui lòng thử lại.", 
        type: "error" 
      });
      setShowDeleteConfirm(false);
    }
  };

  const handleDeleteServiceClick = (pkg, service) => {
    setDeletingServiceInfo({
      packageId: pkg.id,
      serviceId: service.service_id,
      serviceName: service.service_name
    });
    setShowDeleteServiceConfirm(true);
  };

  const confirmDeleteService = async () => {
    if (!deletingServiceInfo) return;

    try {
      const pkgToUpdate = customer.packages.find(p => p.id === deletingServiceInfo.packageId);
      if (!pkgToUpdate) {
        console.error('Không tìm thấy gói để xóa dịch vụ:', deletingServiceInfo.packageId);
        return;
      }

      const updatedPkg = JSON.parse(JSON.stringify(pkgToUpdate));
      
      updatedPkg.services_remaining = updatedPkg.services_remaining.filter(
        s => s.service_id !== deletingServiceInfo.serviceId
      );

      if (updatedPkg.services_remaining.length === 0 && updatedPkg.status !== 'completed') {
        updatedPkg.status = 'completed';
      }

      await onEditPackage({
        ...updatedPkg,
        action: 'delete_service_from_package'
      });
      
      setDeletingServiceInfo(null);
      setShowDeleteServiceConfirm(false);
      // We will now close the main modal, and the parent component will handle the data refresh.
      // This is more reliable than reloading the whole page.
      onClose(); 

    } catch (error) {
      console.error('Lỗi xóa dịch vụ khỏi gói:', error);
      showAlert({ title: "Lỗi", message: "Có lỗi xảy ra khi xóa dịch vụ.", type: "error" });
      setShowDeleteServiceConfirm(false);
    }
  };

  // Reset selected packages when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedPackageIds([]);
    }
  }, [isOpen]);

  if (!customer) return null;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-4 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-3 text-xl">
                <User className="w-6 h-6 text-emerald-600" />
                {customer.name}
              </DialogTitle>
              
              {/* Super Admin bulk delete controls */}
              {isSuperAdmin && customer.packages && customer.packages.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="select-all"
                      checked={selectedPackageIds.length === customer.packages.length && customer.packages.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                    <Label htmlFor="select-all" className="text-sm">
                      Chọn tất cả ({selectedPackageIds.length}/{customer.packages.length})
                    </Label>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteSelected}
                    disabled={selectedPackageIds.length === 0}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Xóa đã chọn ({selectedPackageIds.length})
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>
          
          <ScrollArea className="max-h-[70vh] p-6">
            {/* Thông tin khách hàng */}
            <div className="bg-slate-50 p-4 rounded-lg mb-6">
              <h4 className="font-medium text-slate-900 mb-3">Thông tin khách hàng</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4" />
                  <span>{customer.phone}</span>
                </div>
                {customer.email && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail className="w-4 h-4" />
                    <span>{customer.email}</span>
                  </div>
                )}
                {customer.address && (
                  <div className="flex items-center gap-2 text-slate-600 md:col-span-2">
                    <MapPin className="w-4 h-4" />
                    <span>{customer.address}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Danh sách gói đã mua */}
            <div>
              <h4 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-600" />
                Gói dịch vụ đã mua ({customer.packages?.length || 0})
              </h4>
              
              {!customer.packages || customer.packages.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">Khách hàng chưa mua gói nào</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  {customer.packages.map((pkg) => (
                    <div key={pkg.id} className="border border-slate-200 rounded-lg bg-white">
                      {/* Package Header */}
                      <div className="p-4 border-b border-slate-100">
                        <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            {/* Checkbox for individual package selection - Super Admin only */}
                            {isSuperAdmin && (
                               <Checkbox
                                checked={selectedPackageIds.includes(pkg.id)}
                                onCheckedChange={(checked) => handleSelectPackage(pkg.id, checked)}
                                className="mt-1"
                               />
                            )}
                            
                            <div className="flex-1">
                              <h5 className="text-lg font-semibold text-slate-900">{pkg.package_name}</h5>
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <span className="text-sm text-slate-500 flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  Mua: {format(new Date(pkg.purchase_date), 'dd/MM/yyyy')}
                                </span>
                                {pkg.expiry_date && (
                                  <span className="text-sm text-slate-500 flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    Hết hạn: {format(new Date(pkg.expiry_date), 'dd/MM/yyyy')}
                                  </span>
                                )}
                                <Badge className={getStatusColor(pkg.status)}>
                                  {getStatusName(pkg.status)}
                                </Badge>
                                {getPaymentStatusBadge(pkg.payment_status)}
                              </div>
                              
                              {/* Payment Summary */}
                              <div className="mt-3 bg-slate-50 p-3 rounded-lg">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                  <div>
                                    <span className="text-slate-500">Tổng giá:</span>
                                    <div className="font-semibold text-slate-900">
                                      {(pkg.total_price || 0).toLocaleString('vi-VN')}đ
                                    </div>
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Đã trả:</span>
                                    <div className="font-semibold text-emerald-600">
                                      {(pkg.amount_paid || 0).toLocaleString('vi-VN')}đ
                                    </div>
                                  </div>
                                  <div>
                                    <span className="text-slate-500">Còn lại:</span>
                                    <div className="font-semibold text-red-600">
                                      {(pkg.amount_remaining || 0).toLocaleString('vi-VN')}đ
                                    </div>
                                  </div>
                                  <div className="flex items-end">
                                    {pkg.payment_status !== 'paid' && pkg.amount_remaining > 0 && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          setSelectedPackageForPayment(pkg);
                                          setShowPaymentModal(true);
                                        }}
                                        className="text-emerald-600 hover:text-emerald-700"
                                      >
                                        Thanh toán thêm
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <PermissionGuard module="customer_packages" action="update">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => onEditPackage(pkg)}
                                className="flex-shrink-0"
                              >
                                <Edit className="w-4 h-4 mr-2" />
                                Chỉnh sửa
                              </Button>
                            </PermissionGuard>
                            {isSuperAdmin && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleDeleteSinglePackage(pkg.id)}
                                  className="flex-shrink-0"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Xóa
                                </Button>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Package Content */}
                      <div className="p-4 space-y-4">
                        {/* Services in package */}
                        <div>
                          <h6 className="font-medium text-slate-800 mb-3">Dịch vụ trong gói:</h6>
                          <div className="grid gap-2">
                            {pkg.services_remaining?.map((service, index) => (
                              <div key={index} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                                <div className="flex-1">
                                  <span className="font-medium text-slate-700">{service.service_name}</span>
                                  <div className="flex items-center gap-3 mt-1">
                                    <span className="text-sm text-slate-500">
                                      Còn {service.remaining_quantity}/{service.total_quantity}
                                    </span>
                                    <div className="w-24 bg-slate-200 rounded-full h-2">
                                      <div 
                                        className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                                        style={{ 
                                          width: `${(service.remaining_quantity / service.total_quantity) * 100}%` 
                                        }}
                                      ></div>
                                    </div>
                                  </div>
                                </div>
                                
                                <div className="flex gap-2 items-center">
                                  <PermissionGuard module="customer_packages" action="update">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleEditServiceQuantity(pkg, service)}
                                      className="text-slate-600 hover:text-slate-800"
                                    >
                                      <Edit className="w-4 h-4 mr-1" />
                                      Sửa
                                    </Button>
                                  </PermissionGuard>
                                  {isSuperAdmin && (
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => handleDeleteServiceClick(pkg, service)}
                                    >
                                      <Trash2 className="w-4 h-4 mr-1" />
                                      Xóa
                                    </Button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Payment History */}
                        {pkg.payment_history && pkg.payment_history.length > 0 && (
                          <div>
                            <h6 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                              <CreditCard className="w-4 h-4" />
                              Lịch sử thanh toán:
                            </h6>
                            <div className="max-h-32 overflow-y-auto space-y-2">
                              {pkg.payment_history.map((payment, index) => (
                                <div key={index} className="text-sm p-3 bg-green-50 rounded-lg border-l-4 border-green-200">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <div className="font-medium text-green-900">
                                        {payment.amount?.toLocaleString('vi-VN')}đ
                                      </div>
                                      <div className="text-green-700">
                                        {payment.payment_method === 'cash' ? 'Tiền mặt' : 
                                         payment.payment_method === 'card' ? 'Thẻ' :
                                         payment.payment_method === 'bank_transfer' ? 'Chuyển khoản' :
                                         payment.payment_method === 'online' ? 'Online' : payment.payment_method}
                                      </div>
                                      {payment.employee_name && (
                                        <div className="text-green-600 text-xs">Thu: {payment.employee_name}</div>
                                      )}
                                      {payment.notes && (
                                        <div className="text-green-600 text-xs mt-1">{payment.notes}</div>
                                      )}
                                    </div>
                                    <span className="text-green-600 font-medium text-xs">
                                      {format(new Date(payment.payment_date), 'dd/MM/yyyy')}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Usage History */}
                        {pkg.usage_history && pkg.usage_history.length > 0 && (
                          <div>
                            <h6 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                              <History className="w-4 h-4" />
                              Lịch sử sử dụng:
                            </h6>
                            <div className="max-h-32 overflow-y-auto space-y-2">
                              {pkg.usage_history.map((usage, index) => (
                                <div key={index} className="text-sm p-3 bg-blue-50 rounded-lg border-l-4 border-blue-200">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <span className="font-medium text-blue-900">{usage.service_name}</span>
                                      {usage.employee_name && (
                                        <div className="text-blue-700 mt-1">Nhân viên: {usage.employee_name}</div>
                                      )}
                                      {usage.notes && (
                                        <div className="text-blue-600 mt-1">{usage.notes}</div>
                                      )}
                                    </div>
                                    <span className="text-blue-600 font-medium">
                                      {format(new Date(usage.used_date), 'dd/MM/yyyy')}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Edit Service Quantity Modal */}
      {editingService && (
        <Dialog open={true} onOpenChange={() => { setEditingService(null); setNewQuantity(''); }}>
          <DialogContent className="max-w-md z-[70]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-blue-600" />
                Sửa số lần sử dụng
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  Đang sửa số lượng còn lại cho dịch vụ: <span className="font-semibold">{editingService.serviceName}</span>
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="newQuantity">Số lần còn lại mới</Label>
                <Input
                  id="newQuantity"
                  type="number"
                  min="0"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  placeholder="Nhập số lần mới..."
                />
                <p className="text-xs text-slate-500">
                  Số lần hiện tại: {editingService.currentQuantity}
                </p>
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => { setEditingService(null); setNewQuantity(''); }}
                >
                  Hủy
                </Button>
                <Button 
                  type="button"
                  onClick={handleSaveServiceQuantity}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={isNaN(Number(newQuantity)) || Number(newQuantity) < 0}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Lưu thay đổi
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <DialogContent className="max-w-md z-[110]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="w-5 h-5" />
                Xác nhận xóa gói
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-red-800 font-medium">
                  ⚠️ Bạn có chắc chắn muốn xóa {selectedPackageIds.length} gói đã chọn?
                </p>
                <p className="text-red-700 text-sm mt-2">
                  Hành động này không thể hoàn tác và sẽ xóa vĩnh viễn:
                </p>
                <ul className="text-red-700 text-sm mt-1 ml-4 list-disc">
                  <li>Thông tin gói dịch vụ</li>
                  <li>Lịch sử sử dụng dịch vụ</li>
                  <li>Lịch sử thanh toán</li>
                </ul>
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Hủy bỏ
                </Button>
                <Button 
                  type="button"
                  variant="destructive"
                  onClick={confirmDelete}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Xóa vĩnh viễn
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Service Confirmation Dialog */}
      {showDeleteServiceConfirm && (
        <Dialog open={showDeleteServiceConfirm} onOpenChange={setShowDeleteServiceConfirm}>
          <DialogContent className="max-w-md z-[120]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="w-5 h-5" />
                Xác nhận xóa dịch vụ
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <p className="text-red-800 font-medium">
                  Bạn có chắc muốn xóa dịch vụ "<span className="font-semibold">{deletingServiceInfo?.serviceName}</span>" ra khỏi gói này không?
                </p>
                <p className="text-red-700 text-sm mt-2">
                  Hành động này không thể hoàn tác. Dịch vụ sẽ bị xóa vĩnh viễn khỏi gói của khách hàng.
                </p>
              </div>
              
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowDeleteServiceConfirm(false)}
                >
                  Hủy bỏ
                </Button>
                <Button 
                  type="button"
                  variant="destructive"
                  onClick={confirmDeleteService}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Xóa dịch vụ
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Payment Modal */}
      <PackagePaymentModal
        customerPackage={selectedPackageForPayment}
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setSelectedPackageForPayment(null);
        }}
        onPaymentComplete={handlePaymentComplete}
      />
    </>
  );
}
