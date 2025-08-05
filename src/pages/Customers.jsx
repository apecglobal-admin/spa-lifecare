
import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Filter, Tag } from "lucide-react";
import { Customer } from "@/api/entities";
import { CustomerPackage } from "@/api/entities";
import { Appointment } from "@/api/entities";
import { Branch } from "@/api/entities";
import { CustomerCategory } from "@/api/entities";
import { useBranch } from "../components/branch/BranchContext";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { Pagination } from "../components/ui/pagination";
import { useAlert } from "../components/shared/AlertContext";

import CustomerList from "../components/customers/CustomerList";
import CustomerForm from "../components/customers/CustomerForm";
import CustomerProfile from "../components/customers/CustomerProfile";
import CustomerCategoryManagement from "../components/settings/CustomerCategoryManagement";
import CustomerCategoryForm from "../components/settings/CustomerCategoryForm";


export default function Customers() {
  const { selectedBranch } = useBranch();
  const { showAlert } = useAlert();
  const [customers, setCustomers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [paginatedCustomers, setPaginatedCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterBranch, setFilterBranch] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  // New states for category management
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);


  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  const loadCustomersAndCategories = useCallback(async () => {
    setIsLoading(true);
    try {
      // Load ALL customers from all branches
      const [customersData, branchesData, categoriesData] = await Promise.all([
        Customer.list('-created_date'),
        Branch.list(),
        CustomerCategory.list()
      ]);
      
      // Map branch names and category info to customers
      const branchMap = {};
      branchesData.forEach(branch => {
        branchMap[branch.id] = branch.name;
      });

      const categoryMap = {};
      categoriesData.forEach(cat => {
        categoryMap[cat.id] = cat;
      });
      
      const customersWithDetails = customersData.map(customer => ({
        ...customer,
        branch_name: branchMap[customer.branch_id] || 'Không xác định',
        category: categoryMap[customer.customer_category_id]
      }));
      
      setCustomers(customersWithDetails);
      setBranches(branchesData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Lỗi tải danh sách khách hàng:', error);
      setCustomers([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomersAndCategories();
  }, [loadCustomersAndCategories]);

  useEffect(() => {
    filterCustomers();
  }, [customers, searchQuery, filterCategory, filterBranch]);

  useEffect(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedCustomers(filteredCustomers.slice(startIndex, endIndex));
  }, [filteredCustomers, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1); // Reset page to 1 when filters or search query change
  }, [searchQuery, filterCategory, filterBranch]);

  const filterCustomers = () => {
    let filtered = customers;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(customer =>
        customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.phone?.includes(searchQuery)
      );
    }

    // Filter by customer category
    if (filterCategory !== "all") {
      filtered = filtered.filter(customer => customer.customer_category_id === filterCategory);
    }

    // Filter by branch
    if (filterBranch !== "all") {
      filtered = filtered.filter(customer => customer.branch_id === filterBranch);
    }

    setFilteredCustomers(filtered);
  };

  const handleSaveCustomer = async (customerData) => {
    if (!selectedBranch) {
      console.error('Không có chi nhánh nào được chọn. Không thể lưu khách hàng.');
      return;
    }
    try {
      // Automatically assign current branch when creating/updating
      const dataToSave = { ...customerData, branch_id: selectedBranch.id };
      if (editingCustomer) {
        await Customer.update(editingCustomer.id, dataToSave);
      } else {
        await Customer.create(dataToSave);
      }
      
      setShowForm(false);
      setEditingCustomer(null);
      loadCustomersAndCategories();
    } catch (error) {
      console.error('Lỗi lưu thông tin khách hàng:', error);
    }
  };

  const handleEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setShowForm(true);
  };

  const handleViewCustomer = async (customer) => {
    // Load customer details including packages and appointments from ALL branches
    try {
      const [packages, appointments] = await Promise.all([
        CustomerPackage.filter({ customer_id: customer.id }),
        Appointment.filter({ customer_id: customer.id }, '-appointment_date')
      ]);

      setSelectedCustomer({
        ...customer,
        packages,
        appointments
      });
    } catch (error) {
      console.error('Lỗi tải chi tiết khách hàng:', error);
      setSelectedCustomer(customer);
    }
  };
  
  // New functions for Category Management
  const handleSaveCategory = async (categoryData) => {
    try {
      if (editingCategory) {
        await CustomerCategory.update(editingCategory.id, categoryData);
      } else {
        await CustomerCategory.create(categoryData);
      }
      setShowCategoryForm(false);
      setEditingCategory(null);
      loadCustomersAndCategories(); // Reload all data
      showAlert({ title: "Thành công", message: "Đã lưu loại khách hàng!", type: "success" });
    } catch (error) {
      console.error('Lỗi lưu loại khách hàng:', error);
      showAlert({ title: "Lỗi", message: "Có lỗi xảy ra khi lưu loại khách hàng.", type: "error" });
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa loại khách hàng này? Thao tác này không thể hoàn tác.')) {
      try {
        await CustomerCategory.delete(categoryId);
        loadCustomersAndCategories(); // Reload all data
        showAlert({ title: "Thành công", message: "Đã xóa loại khách hàng!", type: "success" });
      } catch (error) {
        console.error('Lỗi xóa loại khách hàng:', error);
        showAlert({ title: "Lỗi", message: "Có lỗi xảy ra khi xóa. Có thể loại khách hàng này đang được sử dụng.", type: "error" });
      }
    }
  };


  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Khách hàng</h1>
            <p className="text-slate-600">Quản lý cơ sở dữ liệu và hồ sơ khách hàng (Tất cả chi nhánh)</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            <PermissionGuard module="customers" action="create" fallback={null}>
              <Button 
                onClick={() => setShowCategoryManager(true)}
                variant="outline"
                className="w-full md:w-auto"
              >
                <Tag className="w-4 h-4 mr-2" />
                Quản lý loại KH
              </Button>
            </PermissionGuard>
            <PermissionGuard module="customers" action="create">
              <Button 
                onClick={() => setShowForm(true)}
                className="bg-emerald-600 hover:bg-emerald-700 w-full md:w-auto"
                disabled={!selectedBranch}
              >
                <Plus className="w-4 h-4 mr-2" />
                Thêm khách hàng
              </Button>
            </PermissionGuard>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <Input
              placeholder="Tìm khách hàng theo tên, email, hoặc số điện thoại..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Loại khách hàng" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả loại</SelectItem>
                {categories.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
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

        {/* Customer List - Full width */}
        <div>
          <CustomerList
            customers={paginatedCustomers}
            onEditCustomer={handleEditCustomer}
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
              itemsPerPageOptions={[10, 20, 50, 100]}
            />
          )}
        </div>

        {/* Customer Form Modal */}
        {showForm && (
          <PermissionGuard module="customers" action={editingCustomer ? 'update' : 'create'}>
            <CustomerForm
              customer={editingCustomer}
              categories={categories}
              onSave={handleSaveCustomer}
              onCancel={() => {
                setShowForm(false);
                setEditingCustomer(null);
              }}
            />
          </PermissionGuard>
        )}

        {/* Customer Profile Modal */}
        {selectedCustomer && (
          <CustomerProfile
            customer={selectedCustomer}
            onClose={() => setSelectedCustomer(null)}
            onEdit={() => {
              handleEditCustomer(selectedCustomer);
              // Không đóng popup chi tiết khi mở popup chỉnh sửa
            }}
          />
        )}

        {/* Category Management Modal */}
        {showCategoryManager && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4"
            onClick={() => setShowCategoryManager(false)}
          >
            <div 
              className="bg-white p-6 sm:p-8 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <CustomerCategoryManagement
                categories={categories}
                onEdit={(category) => {
                  setEditingCategory(category);
                  setShowCategoryForm(true);
                }}
                onDelete={handleDeleteCategory}
                isLoading={isLoading}
                onAdd={() => {
                  setEditingCategory(null);
                  setShowCategoryForm(true);
                }}
                onClose={() => setShowCategoryManager(false)}
              />
            </div>
          </div>
        )}
        
        {/* Category Form Modal (shown on top of the manager) */}
        {showCategoryForm && (
          <CustomerCategoryForm
            category={editingCategory}
            onSave={handleSaveCategory}
            onCancel={() => { setShowCategoryForm(false); setEditingCategory(null); }}
          />
        )}
      </div>
    </div>
  );
}
