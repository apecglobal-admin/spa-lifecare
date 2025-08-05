
import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Eye, Phone } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CustomerPackage } from "@/api/entities";
import { Customer } from "@/api/entities";
import { Package as PackageEntity } from "@/api/entities";
import { Branch } from "@/api/entities";
import { Employee } from "@/api/entities";
import { useBranch } from "../components/branch/BranchContext";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { useAlert } from "../components/shared/AlertContext";
import { Badge } from "@/components/ui/badge";

import CustomerPackageList from "../components/customer-packages/CustomerPackageList";
import CustomerPackageForm from "../components/customer-packages/CustomerPackageForm";
import CustomerPackageDetailModal from "../components/customer-packages/CustomerPackageDetailModal";
import { Pagination } from "../components/ui/pagination";

export default function CustomerPackages() {
  const { selectedBranch } = useBranch();
  const { showAlert } = useAlert();
  const [customerPackages, setCustomerPackages] = useState([]);
  const [customersWithPackages, setCustomersWithPackages] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [branches, setBranches] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterBranch, setFilterBranch] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [paginatedCustomers, setPaginatedCustomers] = useState([]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load ALL customer packages from all branches
      const [packagesData, customersData, packageTemplatesData, branchesData, employeesData] = await Promise.all([
        CustomerPackage.list('-purchase_date'),
        Customer.list(),
        PackageEntity.list(),
        Branch.list(),
        Employee.list()
      ]);

      setCustomerPackages(packagesData);
      setCustomers(customersData);
      setPackages(packageTemplatesData);
      setBranches(branchesData);
      setEmployees(employeesData);

      // Create branch map for easy lookup
      const branchMap = {};
      branchesData.forEach(branch => {
        branchMap[branch.id] = branch.name;
      });

      // Tạo danh sách khách hàng có gói kèm thông tin chi tiết và chi nhánh
      const customerMap = new Map();
      customersData.forEach(customer => {
        customerMap.set(customer.id, customer);
      });

      const customersWithPackageData = [];
      const groupedByCustomer = packagesData.reduce((acc, pkg) => {
        if (!acc[pkg.customer_id]) {
          acc[pkg.customer_id] = [];
        }
        // Add branch name to package
        const packageWithBranch = {
          ...pkg,
          branch_name: branchMap[pkg.branch_id] || 'Không xác định'
        };
        acc[pkg.customer_id].push(packageWithBranch);
        return acc;
      }, {});

      Object.keys(groupedByCustomer).forEach(customerId => {
        const customerInfo = customerMap.get(customerId);
        if (customerInfo) {
          const customerPackages = groupedByCustomer[customerId];

          // Check if customer has any packages with pending or partial payment
          const pendingPackages = customerPackages.filter(pkg =>
            pkg.payment_status === 'pending' || pkg.payment_status === 'partial'
          );

          const totalPendingAmount = pendingPackages.reduce((sum, pkg) => sum + (pkg.amount_remaining || 0), 0);

          customersWithPackageData.push({
            ...customerInfo,
            packages: customerPackages, // Include all packages for the customer
            hasPendingPayment: pendingPackages.length > 0, // Add a flag
            totalPendingAmount: totalPendingAmount // Add total pending amount
          });
        }
      });

      setCustomersWithPackages(customersWithPackageData);

      // Pending payment customers list logic removed, now integrated into customersWithPackages

    } catch (error) {
      console.error('Lỗi tải dữ liệu gói khách hàng:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    let filtered = customersWithPackages;

    if (searchQuery) {
      filtered = filtered.filter(customer =>
        customer.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.phone?.includes(searchQuery) ||
        customer.email?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter(customer =>
        customer.packages.some(pkg => pkg.status === filterStatus)
      );
    }

    if (filterBranch !== "all") {
      filtered = filtered.filter(customer =>
        customer.packages.some(pkg => pkg.branch_id === filterBranch)
      );
    }

    setFilteredCustomers(filtered);
  }, [customersWithPackages, searchQuery, filterStatus, filterBranch]);

  useEffect(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedCustomers(filteredCustomers.slice(startIndex, endIndex));
  }, [filteredCustomers, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, filterBranch]);

  const handleSavePackage = async (packageData, returnCreated = false) => {
    if (!selectedBranch) return;
    try {
      // Automatically assign current branch when creating/updating
      const dataToSave = { ...packageData, branch_id: selectedBranch.id };
      let result;
      if (editingPackage) {
        result = await CustomerPackage.update(editingPackage.id, dataToSave);
      } else {
        result = await CustomerPackage.create(dataToSave);
      }

      setShowForm(false);
      setEditingPackage(null);
      loadData();

      if (returnCreated) {
        return result;
      }
    } catch (error) {
      console.error('Lỗi lưu gói khách hàng:', error);
      throw error;
    }
  };

  const handleEditPackage = async (pkg) => {
    // Kiểm tra xem có phải là cập nhật số lượng dịch vụ không
    if (pkg.action === 'update_service_quantity') {
      try {
        // Cập nhật package với thông tin dịch vụ mới
        const { action, updated_service, ...packageData } = pkg;
        
        // Thêm vào usage history nếu số lượng bị giảm
        if (updated_service.new_quantity < updated_service.old_quantity) {
          const usageRecord = {
            service_id: updated_service.service_id,
            service_name: packageData.services_remaining.find(s => s.service_id === updated_service.service_id)?.service_name || 'Dịch vụ',
            used_date: new Date().toISOString().split('T')[0],
            employee_name: "Điều chỉnh thủ công",
            notes: `Giảm từ ${updated_service.old_quantity} xuống ${updated_service.new_quantity} lần`
          };
          
          packageData.usage_history = [...(packageData.usage_history || []), usageRecord];
        }
        
        await CustomerPackage.update(pkg.id, packageData);
        loadData();
        showAlert({ title: "Thành công", message: "Đã cập nhật số lần sử dụng dịch vụ!", type: "success" });
      } catch (error) {
        console.error('Lỗi cập nhật package:', error);
        showAlert({ title: "Lỗi", message: "Không thể cập nhật số lần sử dụng.", type: "error" });
      }
    } else if (pkg.action === 'delete_service_from_package') {
        try {
            const { action, ...packageData } = pkg;
            await CustomerPackage.update(pkg.id, packageData);
            showAlert({ title: "Thành công", message: "Đã xóa dịch vụ khỏi gói!", type: "success" });
            // Now, we explicitly call loadData() to refresh the state reliably.
            loadData();
        } catch (error) {
            console.error('Lỗi xóa dịch vụ khỏi gói:', error);
            showAlert({ title: "Lỗi", message: "Không thể xóa dịch vụ.", type: "error" });
        }
    } else {
      // Logic cũ cho việc chỉnh sửa package thông thường
      setEditingPackage(pkg);
      setShowForm(true);
    }
  };

  const handleViewCustomer = (customer) => {
    setSelectedCustomer(customer);
  };

  const handleUseService = async (packageId, serviceId) => {
    try {
      const pkg = customerPackages.find(p => p.id === packageId);
      if (!pkg) return;

      const serviceIndex = pkg.services_remaining.findIndex(s => s.service_id === serviceId);
      if (serviceIndex === -1 || pkg.services_remaining[serviceIndex].remaining_quantity <= 0) {
        showAlert({ title: "Thông báo", message: "Dịch vụ này đã hết lượt sử dụng trong gói.", type: "info" });
        return;
      }

      // Create a deep copy to avoid direct state mutation issues
      const updatedPkg = { 
        ...pkg, 
        services_remaining: [...pkg.services_remaining], 
        usage_history: [...(pkg.usage_history || [])] 
      };
      
      // Decrement the service quantity
      updatedPkg.services_remaining[serviceIndex] = {
        ...updatedPkg.services_remaining[serviceIndex],
        remaining_quantity: updatedPkg.services_remaining[serviceIndex].remaining_quantity - 1
      };

      // Add usage record
      const usageRecord = {
        service_id: serviceId,
        service_name: updatedPkg.services_remaining[serviceIndex].service_name,
        used_date: new Date().toISOString().split('T')[0],
        employee_name: "Sử dụng trực tiếp", // Mark as direct usage
        notes: "Sử dụng trực tiếp từ gói (không qua lịch hẹn)"
      };

      updatedPkg.usage_history.push(usageRecord);

      // Check if package should be marked as completed
      const totalRemaining = updatedPkg.services_remaining.reduce((sum, s) => sum + s.remaining_quantity, 0);
      if (totalRemaining === 0) {
        updatedPkg.status = 'completed';
      }

      // Update the package
      await CustomerPackage.update(packageId, updatedPkg);
      
      // Reload data to refresh the UI
      loadData();

      showAlert({ 
        title: "Thành công", 
        message: `Đã sử dụng 1 lần dịch vụ "${updatedPkg.services_remaining[serviceIndex].service_name}" từ gói!`, 
        type: "success" 
      });
    } catch (error) {
      console.error('Lỗi sử dụng dịch vụ:', error);
      showAlert({ title: "Lỗi", message: "Đã xảy ra lỗi khi sử dụng dịch vụ.", type: "error" });
    }
  };

  const handleDeletePackages = async (packageIds) => {
    try {
      // Delete packages one by one
      for (const packageId of packageIds) {
        await CustomerPackage.delete(packageId);
      }
      
      // Reload data after deletion and ensure state updates are complete before potential unmount
      await loadData(); 
      showAlert({ 
        title: "Thành công", 
        message: `Đã xóa ${packageIds.length} gói thành công!`, 
        type: "success" 
      });
    } catch (error) {
      console.error('Lỗi xóa gói:', error);
      throw error; // Re-throw to let the modal handle the error display
    }
  };

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Khách hàng đã mua gói</h1>
            <p className="text-slate-600">
              Quản lý khách hàng và gói dịch vụ đã mua (Tất cả chi nhánh)
            </p>
          </div>
          <PermissionGuard module="customer_packages" action="create">
            <Button
              onClick={() => setShowForm(true)}
              className="bg-emerald-600 hover:bg-emerald-700 w-full md:w-auto"
              disabled={!selectedBranch}
            >
              <Plus className="w-4 h-4 mr-2" />
              Bán gói dịch vụ
            </Button>
          </PermissionGuard>
        </div>

        {!selectedBranch ? (
          <div className="text-center py-12">
            <p className="text-slate-500">Vui lòng chọn chi nhánh để bán gói dịch vụ mới</p>
          </div>
        ) : (
          <>
            {/* Search and Filter */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Tìm theo tên khách hàng, số điện thoại hoặc email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Trạng thái gói" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                    <SelectItem value="active">Đang sử dụng</SelectItem>
                    <SelectItem value="completed">Đã hoàn thành</SelectItem>
                    <SelectItem value="expired">Hết hạn</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterBranch} onValueChange={setFilterBranch}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Chi nhánh" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả chi nhánh</SelectItem>
                    {branches.map(branch => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Pending Payment Section removed */}

            {/* Main Content - Single Column Layout */}
            <CustomerPackageList
              customers={paginatedCustomers}
              onViewCustomer={handleViewCustomer}
              isLoading={isLoading}
              showBranchColumn={true}
            />

            {!isLoading && (
              <Pagination
                currentPage={currentPage}
                totalItems={filteredCustomers.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                itemsPerPageOptions={[10, 15, 30, 50]}
              />
            )}

            {/* Customer Package Detail Modal */}
            <CustomerPackageDetailModal
              customer={selectedCustomer}
              isOpen={!!selectedCustomer}
              onClose={() => setSelectedCustomer(null)}
              onEditPackage={handleEditPackage}
              onUseService={handleUseService}
              onDeletePackages={handleDeletePackages}
            />

            <PermissionGuard module="customer_packages" action="create">
              {showForm && (
                <CustomerPackageForm
                  package={editingPackage}
                  customers={customers}
                  packages={packages}
                  employees={employees}
                  onSave={handleSavePackage}
                  onCancel={() => {
                    setShowForm(false);
                    setEditingPackage(null);
                  }}
                />
              )}
            </PermissionGuard>
          </>
        )}
      </div>
    </div>
  );
}
