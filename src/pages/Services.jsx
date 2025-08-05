
import React, { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Upload, Download } from "lucide-react";
import { Service } from "@/api/entities";
import { Package } from "@/api/entities";
import { ServiceCategory } from "@/api/entities";
import { useAlert } from '../components/shared/AlertContext';

import ServiceList from "../components/services/ServiceList";
import ServiceForm from "../components/services/ServiceForm";
import PackageList from "../components/services/PackageList";
import PackageForm from "../components/services/PackageForm";
import ServiceCategoryList from "../components/service-categories/ServiceCategoryList";
import ServiceCategoryForm from "../components/service-categories/ServiceCategoryForm";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { Pagination } from "../components/ui/pagination";

export default function Services() {
  const [services, setServices] = useState([]);
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);

  const [filteredServices, setFilteredServices] = useState([]);
  const [filteredPackages, setFilteredPackages] = useState([]);
  const [filteredCategories, setFilteredCategories] = useState([]);

  const [activeTab, setActiveTab] = useState("services"); // services, packages, categories
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [showPackageForm, setShowPackageForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  const [editingService, setEditingService] = useState(null);
  const [editingPackage, setEditingPackage] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const { showAlert } = useAlert();
  const fileInputRef = useRef(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [paginatedItems, setPaginatedItems] = useState([]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [servicesData, packagesData, categoriesData] = await Promise.all([
        Service.list('-created_date'),
        Package.list('-created_date'),
        ServiceCategory.list('-created_date')
      ]);
      setServices(servicesData);
      setPackages(packagesData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Lỗi tải dữ liệu:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    filterData();
  }, [services, packages, categories, searchQuery, activeTab]);

  useEffect(() => {
    const getCurrentItems = () => {
      if (activeTab === 'services') return filteredServices;
      if (activeTab === 'packages') return filteredPackages;
      if (activeTab === 'categories') return filteredCategories;
      return [];
    };

    const currentItems = getCurrentItems();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedItems(currentItems.slice(startIndex, endIndex));
  }, [filteredServices, filteredPackages, filteredCategories, currentPage, itemsPerPage, activeTab]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeTab]);

  const filterData = () => {
    if (searchQuery) {
      if (activeTab === 'services') {
        const filtered = services.filter(service =>
          service.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredServices(filtered);
      } else if (activeTab === 'packages') {
        const filteredPkg = packages.filter(pkg =>
          pkg.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredPackages(filteredPkg);
      } else if (activeTab === 'categories') {
        const filteredCat = categories.filter(cat =>
          cat.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredCategories(filteredCat);
      }
    } else {
      setFilteredServices(services);
      setFilteredPackages(packages);
      setFilteredCategories(categories);
    }
  };

  const handleSaveService = async (serviceData) => {
    try {
      if (editingService) {
        await Service.update(editingService.id, serviceData);
      } else {
        await Service.create(serviceData);
      }
      
      setShowServiceForm(false);
      setEditingService(null);
      loadData();
    } catch (error) {
      console.error('Lỗi lưu dịch vụ:', error);
    }
  };

  const handleSavePackage = async (packageData) => {
    try {
      if (editingPackage) {
        await Package.update(editingPackage.id, packageData);
      } else {
        await Package.create(packageData);
      }
      
      setShowPackageForm(false);
      setEditingPackage(null);
      loadData();
    } catch (error) {
      console.error('Lỗi lưu gói dịch vụ:', error);
    }
  };
  
  const handleSaveCategory = async (categoryData) => {
    try {
      if (editingCategory) {
        await ServiceCategory.update(editingCategory.id, categoryData);
      } else {
        await ServiceCategory.create(categoryData);
      }
      
      setShowCategoryForm(false);
      setEditingCategory(null);
      loadData();
    } catch (error) {
      console.error('Lỗi lưu danh mục:', error);
    }
  };

  const handleDeleteService = async (serviceId) => {
    try {
      await Service.delete(serviceId);
      loadData();
    } catch (error) {
      console.error('Lỗi xóa dịch vụ:', error);
    }
  };

  const handleDeletePackage = async (packageId) => {
    try {
      await Package.delete(packageId);
      loadData();
    } catch (error) {
      console.error('Lỗi xóa gói dịch vụ:', error);
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    try {
      await ServiceCategory.delete(categoryId);
      loadData();
    } catch (error) {
      console.error('Lỗi xóa danh mục:', error);
    }
  };
  
  // --- Import/Export Logic ---

  const categoryNameMapping = {
    facial: 'Chăm sóc da',
    massage: 'Massage',
    body_treatment: 'Chăm sóc cơ thể',
    medical: 'Y tế',
    consultation: 'Tư vấn',
    other: 'Khác'
  };

  const reverseCategoryNameMapping = Object.fromEntries(
    Object.entries(categoryNameMapping).map(([key, value]) => [value, key])
  );

  const downloadCSV = (data, filename) => {
    if (!data || data.length === 0) {
      showAlert({ title: "Thông báo", message: "Không có dữ liệu để xuất.", type: "warning" });
      return;
    }
    
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.map(header => `"${header.replace(/"/g, '""')}"`).join(','),
      ...data.map(row => 
        headers.map(fieldName => {
          const value = row[fieldName];
          const formattedValue = value === null || value === undefined ? '' : String(value);
          return `"${formattedValue.replace(/"/g, '""')}"`;
        }).join(',')
      )
    ];

    const csvString = `\uFEFF${csvRows.join('\r\n')}`;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportServices = () => {
    if (services.length === 0) {
      showAlert({ title: "Thông báo", message: "Không có dịch vụ để xuất.", type: "warning" });
      return;
    }

    const exportData = services.map(service => ({
      'Tên dịch vụ': service.name || '',
      'Mô tả': service.description || '',
      'Giá (VND)': service.price || 0,
      'Thời gian (phút)': service.duration || 0,
      'Danh mục': categoryNameMapping[service.category] || 'Khác',
      'Trạng thái': service.is_active ? 'Hoạt động' : 'Không hoạt động'
    }));

    downloadCSV(exportData, `danh_sach_dich_vu_${new Date().toISOString().split('T')[0]}.csv`);
    showAlert({ title: "Thành công", message: "Đã xuất file danh sách dịch vụ!", type: "success" });
  };

  const handleImportServices = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      showAlert({ title: "Lỗi", message: "Vui lòng chọn file CSV.", type: "error" });
      return;
    }

    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        showAlert({ title: "Lỗi", message: "File CSV phải có ít nhất 1 dòng dữ liệu (ngoài header).", type: "error" });
        return;
      }

      // Parse headers from the first line to map column names to indices
      const headerLine = lines[0];
      const headers = headerLine.split(',').map(h => h.trim().replace(/"/g, ''));
      const headerMap = {
        'Tên dịch vụ': -1,
        'Mô tả': -1,
        'Giá (VND)': -1,
        'Thời gian (phút)': -1,
        'Danh mục': -1,
        'Trạng thái': -1
      };
      headers.forEach((h, i) => {
        if (headerMap.hasOwnProperty(h)) {
          headerMap[h] = i;
        }
      });

      // Check if essential headers are present
      const requiredHeaders = ['Tên dịch vụ', 'Giá (VND)', 'Thời gian (phút)'];
      for (const reqHeader of requiredHeaders) {
        if (headerMap[reqHeader] === -1) {
          showAlert({ title: "Lỗi", message: `File CSV thiếu cột bắt buộc: "${reqHeader}".`, type: "error" });
          return;
        }
      }

      const serviceData = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(v => v.trim().replace(/"/g, '')); // Split by comma, but not inside quotes
        
        const name = values[headerMap['Tên dịch vụ']] || '';
        const description = values[headerMap['Mô tả']] || '';
        const price = Number(values[headerMap['Giá (VND)']]) || 0;
        const duration = Number(values[headerMap['Thời gian (phút)']]) || 0;
        const categoryKey = values[headerMap['Danh mục']] ? reverseCategoryNameMapping[values[headerMap['Danh mục']]] : 'other';
        const isActiveStr = values[headerMap['Trạng thái']] ? values[headerMap['Trạng thái']].toLowerCase() : '';
        const is_active = (isActiveStr === 'hoạt động' || isActiveStr === 'true'); // Default to true if not specified
        
        // Basic validation for required fields
        if (name && price > 0 && duration > 0) {
          serviceData.push({
            name,
            description,
            price,
            duration,
            category: categoryKey,
            is_active: is_active,
            branch_id: 'main-branch' // Assuming services are for a main/shared branch
          });
        } else {
          console.warn(`Dòng ${i + 1} bị bỏ qua do dữ liệu không hợp lệ:`, lines[i]);
        }
      }

      if (serviceData.length === 0) {
        showAlert({ title: "Lỗi", message: "Không tìm thấy dữ liệu dịch vụ hợp lệ trong file.", type: "error" });
        return;
      }

      let successCount = 0;
      let errorCount = 0;
      for (const sData of serviceData) {
        try {
          await Service.create(sData);
          successCount++;
        } catch (error) {
          console.error('Lỗi tạo dịch vụ:', sData.name, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        loadData();
        showAlert({ 
          title: "Hoàn tất", 
          message: `Đã nhập thành công ${successCount} dịch vụ${errorCount > 0 ? `, ${errorCount} dịch vụ bị lỗi` : ''}.`, 
          type: successCount > errorCount ? "success" : "warning" 
        });
      } else {
        showAlert({ title: "Lỗi", message: "Không thể nhập dịch vụ nào. Vui lòng kiểm tra lại file.", type: "error" });
      }

    } catch (error) {
      console.error('Lỗi đọc hoặc xử lý file CSV:', error);
      showAlert({ title: "Lỗi", message: `Không thể đọc hoặc xử lý file CSV: ${error.message}. Vui lòng kiểm tra định dạng file.`, type: "error" });
    } finally {
      event.target.value = ''; // Clear the file input
    }
  };

  // --- End Import/Export Logic ---

  const getButtonText = () => {
    if (activeTab === 'services') return 'Thêm dịch vụ';
    if (activeTab === 'packages') return 'Thêm gói';
    if (activeTab === 'categories') return 'Thêm danh mục';
  };

  const handleAddClick = () => {
    if (activeTab === 'services') setShowServiceForm(true);
    if (activeTab === 'packages') setShowPackageForm(true);
    if (activeTab === 'categories') setShowCategoryForm(true);
  };
  
  const getSearchPlaceholder = () => {
    if (activeTab === 'services') return 'Tìm kiếm dịch vụ...';
    if (activeTab === 'packages') return 'Tìm kiếm gói...';
    if (activeTab === 'categories') return 'Tìm kiếm danh mục...';
  };

  const getCurrentTotalItems = () => {
    if (activeTab === 'services') return filteredServices.length;
    if (activeTab === 'packages') return filteredPackages.length;
    if (activeTab === 'categories') return filteredCategories.length;
    return 0;
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Quản lý Dịch vụ & Gói</h1>
            <p className="text-slate-600">Quản lý các dịch vụ, gói và danh mục của spa (Chung tất cả chi nhánh)</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PermissionGuard module="services" action="view">
               <Button 
                 variant="outline" 
                 onClick={handleExportServices} 
                 disabled={activeTab !== 'services' || services.length === 0} 
                 className="text-blue-600 border-blue-200 hover:bg-blue-50"
               >
                 <Download className="w-4 h-4 mr-2" />
                 Xuất CSV
               </Button>
            </PermissionGuard>
            <PermissionGuard module="services" action="create">
               <Button 
                 variant="outline" 
                 onClick={handleImportServices} 
                 disabled={activeTab !== 'services'} 
                 className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
               >
                 <Upload className="w-4 h-4 mr-2" />
                 Nhập CSV
               </Button>
            </PermissionGuard>
            <PermissionGuard module="services" action="create">
              <Button 
                onClick={handleAddClick}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                {getButtonText()}
              </Button>
            </PermissionGuard>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept=".csv"
          style={{ display: 'none' }}
        />

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-slate-200">
          <Button
            variant={activeTab === "services" ? "default" : "ghost"}
            onClick={() => setActiveTab("services")}
            className={activeTab === 'services' ? 'border-b-2 border-emerald-600 rounded-none' : 'rounded-none'}
          >
            Dịch vụ lẻ
          </Button>
          <Button
            variant={activeTab === "packages" ? "default" : "ghost"}
            onClick={() => setActiveTab("packages")}
            className={activeTab === 'packages' ? 'border-b-2 border-emerald-600 rounded-none' : 'rounded-none'}
          >
            Gói dịch vụ (Liệu trình)
          </Button>
          <Button
            variant={activeTab === "categories" ? "default" : "ghost"}
            onClick={() => setActiveTab("categories")}
            className={activeTab === 'categories' ? 'border-b-2 border-emerald-600 rounded-none' : 'rounded-none'}
          >
            Danh mục
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
          <Input
            placeholder={getSearchPlaceholder()}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 max-w-md"
          />
        </div>

        {/* Content */}
        {activeTab === "services" && (
          <>
            <ServiceList
              services={paginatedItems}
              onEdit={(service) => {
                setEditingService(service);
                setShowServiceForm(true);
              }}
              onDelete={handleDeleteService}
              isLoading={isLoading}
              showBranchColumn={true}
            />
            
            <Pagination
              currentPage={currentPage}
              totalItems={getCurrentTotalItems()}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={setItemsPerPage}
              itemsPerPageOptions={[8, 12, 24, 48]}
            />
            <div className="mt-8 p-4 bg-blue-50 border-l-4 border-blue-500 text-blue-800 rounded-r-lg">
                <p className="font-bold mb-2">Hướng dẫn nhập file CSV dịch vụ:</p>
                <p className="text-sm mb-2">File CSV cần có các cột theo thứ tự hoặc với tên chính xác: <code>Tên dịch vụ, Mô tả, Giá (VND), Thời gian (phút), Danh mục, Trạng thái</code></p>
                <p className="text-sm">
                  • Các cột bắt buộc: "Tên dịch vụ", "Giá (VND)", "Thời gian (phút)".<br/>
                  • "Danh mục": Phải là một trong các giá trị sau: {Object.values(categoryNameMapping).join(', ')} (ví dụ: "Chăm sóc da").<br/>
                  • "Trạng thái": "Hoạt động" hoặc "Không hoạt động". Nếu để trống, mặc định là "Hoạt động".
                </p>
            </div>
          </>
        )}
        
        {activeTab === 'packages' && (
          <>
            <PackageList
              packages={paginatedItems}
              onEdit={(pkg) => {
                setEditingPackage(pkg);
                setShowPackageForm(true);
              }}
              onDelete={handleDeletePackage}
              isLoading={isLoading}
              showBranchColumn={true}
            />
            
            <Pagination
              currentPage={currentPage}
              totalItems={getCurrentTotalItems()}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={setItemsPerPage}
              itemsPerPageOptions={[8, 12, 24, 48]}
            />
          </>
        )}
        
        {activeTab === 'categories' && (
           <>
             <ServiceCategoryList
              categories={paginatedItems}
              onEdit={(category) => {
                setEditingCategory(category);
                setShowCategoryForm(true);
              }}
              onDelete={handleDeleteCategory}
              isLoading={isLoading}
            />
            
            <Pagination
              currentPage={currentPage}
              totalItems={getCurrentTotalItems()}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={setItemsPerPage}
              itemsPerPageOptions={[8, 12, 24, 48]}
            />
           </>
        )}

        {/* Forms */}
        {showServiceForm && (
          <PermissionGuard module="services" action={editingService ? 'update' : 'create'}>
            <ServiceForm
              service={editingService}
              onSave={handleSaveService}
              onCancel={() => {
                setShowServiceForm(false);
                setEditingService(null);
              }}
            />
          </PermissionGuard>
        )}

        {showPackageForm && (
          <PermissionGuard module="services" action={editingPackage ? 'update' : 'create'}>
            <PackageForm
              package={editingPackage}
              services={services}
              onSave={handleSavePackage}
              onCancel={() => {
                setShowPackageForm(false);
                setEditingPackage(null);
              }}
            />
          </PermissionGuard>
        )}
        
        {showCategoryForm && (
          <PermissionGuard module="services" action={editingCategory ? 'update' : 'create'}>
            <ServiceCategoryForm
              category={editingCategory}
              onSave={handleSaveCategory}
              onCancel={() => {
                setShowCategoryForm(false);
                setEditingCategory(null);
              }}
            />
          </PermissionGuard>
        )}
      </div>
    </div>
  );
}
