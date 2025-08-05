import React, { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Upload, Download } from "lucide-react";
import { Employee } from "@/api/entities";
import { useBranch } from "../components/branch/BranchContext";
import { useAuth } from "../components/auth/AuthProvider";
import { useAlert } from "../components/shared/AlertContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import EmployeeList from "../components/employees/EmployeeList";
import EmployeeForm from "../components/employees/EmployeeForm";
import EmployeeProfileModal from "../components/employees/EmployeeProfileModal";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { Pagination } from "../components/ui/pagination";

export default function Employees() {
  const { selectedBranch } = useBranch();
  const { permissions, isLoading: isAuthLoading } = useAuth();
  const { showAlert } = useAlert();
  const fileInputRef = useRef(null);

  // State for Employees only
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterPosition, setFilterPosition] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSpecialty, setFilterSpecialty] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [paginatedEmployees, setPaginatedEmployees] = useState([]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const branchFilter = selectedBranch ? { branch_id: selectedBranch.id } : {};
      const employeesData = selectedBranch ? await Employee.filter(branchFilter, '-created_date') : [];
      setEmployees(employeesData);
    } catch (error) {
      console.error('Lỗi tải dữ liệu:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Effect to filter data based on search and filters
  useEffect(() => {
    filterData();
  }, [employees, searchQuery, filterPosition, filterStatus, filterSpecialty]);

  // Effect to paginate filtered data
  useEffect(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedEmployees(filteredEmployees.slice(startIndex, endIndex));
  }, [filteredEmployees, currentPage, itemsPerPage]);

  // Effect to reset current page when filters or search query change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterPosition, filterStatus, filterSpecialty]);

  const filterData = () => {
    let filtered = employees;

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(employee =>
        employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        employee.position?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Position filter
    if (filterPosition !== "all") {
      filtered = filtered.filter(employee => 
        employee.position?.toLowerCase() === filterPosition.toLowerCase()
      );
    }

    // Status filter
    if (filterStatus !== "all") {
      const isActive = filterStatus === "active";
      filtered = filtered.filter(employee => employee.is_active === isActive);
    }

    // Specialty filter
    if (filterSpecialty !== "all") {
      filtered = filtered.filter(employee => 
        employee.specialties?.some(specialty => 
          specialty.toLowerCase() === filterSpecialty.toLowerCase()
        )
      );
    }

    setFilteredEmployees(filtered);
  };

  // Get unique positions for filter
  const uniquePositions = [...new Set(employees.map(emp => emp.position).filter(Boolean))];
  
  // Get unique specialties for filter
  const uniqueSpecialties = [...new Set(
    employees.flatMap(emp => emp.specialties || []).filter(Boolean)
  )];

  const handleSaveEmployee = async (employeeData) => {
    if (!selectedBranch) return;
    try {
      const dataToSave = { ...employeeData, branch_id: selectedBranch.id };
      if (editingEmployee) {
        await Employee.update(editingEmployee.id, dataToSave);
      } else {
        await Employee.create(dataToSave);
      }
      setShowEmployeeForm(false);
      setEditingEmployee(null);
      loadData();
    } catch (error) {
      console.error('Lỗi lưu thông tin nhân viên:', error);
    }
  };

  const handleDeleteEmployee = async (employeeId) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa nhân viên này?')) {
      try {
        await Employee.delete(employeeId);
        loadData();
      } catch (error) {
        console.error('Lỗi xóa nhân viên:', error);
      }
    }
  };

  // Export employees to CSV
  const handleExportEmployees = () => {
    if (!selectedBranch || employees.length === 0) {
      showAlert({ title: "Thông báo", message: "Không có dữ liệu nhân viên để xuất.", type: "warning" });
      return;
    }

    const exportData = employees.map(emp => ({
      'Tên nhân viên': emp.name || '',
      'Email': emp.email || '',
      'Số điện thoại': emp.phone || '',
      'Chức vụ': emp.position || '',
      'Chuyên môn': emp.specialties ? emp.specialties.join('; ') : '',
      'Trạng thái': emp.is_active ? 'Đang làm việc' : 'Nghỉ việc',
      'Chi nhánh': selectedBranch.name
    }));

    downloadCSV(exportData, `danh_sach_nhan_vien_${selectedBranch.name}_${new Date().toISOString().split('T')[0]}.csv`);
    showAlert({ title: "Thành công", message: "Đã xuất file danh sách nhân viên!", type: "success" });
  };

  // Import employees from CSV
  const handleImportEmployees = () => {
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

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const employeeData = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
        
        if (values.length >= 2) { // At least name and position
          const employee = {
            name: values[0] || '',
            email: values[1] || '',
            phone: values[2] || '',
            position: values[3] || '',
            specialties: values[4] ? values[4].split(';').map(s => s.trim()).filter(Boolean) : [],
            is_active: values[5] ? (values[5].toLowerCase() === 'đang làm việc' || values[5].toLowerCase() === 'true') : true,
            branch_id: selectedBranch.id
          };

          if (employee.name && employee.position) {
            employeeData.push(employee);
          }
        }
      }

      if (employeeData.length === 0) {
        showAlert({ title: "Lỗi", message: "Không tìm thấy dữ liệu nhân viên hợp lệ trong file.", type: "error" });
        return;
      }

      // Create employees in batches
      let successCount = 0;
      let errorCount = 0;

      for (const empData of employeeData) {
        try {
          await Employee.create(empData);
          successCount++;
        } catch (error) {
          console.error('Lỗi tạo nhân viên:', empData.name, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        loadData();
        showAlert({ 
          title: "Hoàn tất", 
          message: `Đã nhập thành công ${successCount} nhân viên${errorCount > 0 ? `, ${errorCount} nhân viên bị lỗi` : ''}.`, 
          type: successCount > errorCount ? "success" : "warning" 
        });
      } else {
        showAlert({ title: "Lỗi", message: "Không thể nhập nhân viên nào. Vui lòng kiểm tra lại file.", type: "error" });
      }

    } catch (error) {
      console.error('Lỗi đọc file:', error);
      showAlert({ title: "Lỗi", message: "Không thể đọc file CSV. Vui lòng kiểm tra định dạng file.", type: "error" });
    }

    // Reset file input
    event.target.value = '';
  };

  // CSV download helper
  const downloadCSV = (data, filename) => {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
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

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Quản lý Nhân viên</h1>
            <p className="text-slate-600">
              Quản lý hồ sơ nhân viên tại {selectedBranch?.name || '...'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PermissionGuard module="employees" action="view">
              <Button
                variant="outline"
                onClick={handleExportEmployees}
                disabled={!selectedBranch || employees.length === 0}
                className="text-blue-600 border-blue-200 hover:bg-blue-50"
              >
                <Download className="w-4 h-4 mr-2" />
                Xuất CSV
              </Button>
            </PermissionGuard>
            <PermissionGuard module="employees" action="create">
              <Button
                variant="outline"
                onClick={handleImportEmployees}
                disabled={!selectedBranch}
                className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
              >
                <Upload className="w-4 h-4 mr-2" />
                Nhập CSV
              </Button>
            </PermissionGuard>
            <PermissionGuard module="employees" action="create">
              <Button
                onClick={() => {
                  setEditingEmployee(null);
                  setShowEmployeeForm(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={!selectedBranch}
              >
                <Plus className="w-4 h-4 mr-2" />
                Thêm nhân viên
              </Button>
            </PermissionGuard>
          </div>
        </div>

        {/* Hidden file input for CSV import */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />

        {/* Search and Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <Input
              placeholder="Tìm nhân viên theo tên, email hoặc vị trí..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              disabled={!selectedBranch}
            />
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Position Filter */}
            <Select value={filterPosition} onValueChange={setFilterPosition}>
              <SelectTrigger className="w-full sm:w-[150px]" disabled={!selectedBranch}>
                <SelectValue placeholder="Vị trí" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả vị trí</SelectItem>
                {uniquePositions.map(position => (
                  <SelectItem key={position} value={position}>{position}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full sm:w-[140px]" disabled={!selectedBranch}>
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="active">Đang làm</SelectItem>
                <SelectItem value="inactive">Nghỉ việc</SelectItem>
              </SelectContent>
            </Select>

            {/* Specialty Filter */}
            <Select value={filterSpecialty} onValueChange={setFilterSpecialty}>
              <SelectTrigger className="w-full sm:w-[150px]" disabled={!selectedBranch}>
                <SelectValue placeholder="Chuyên môn" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả chuyên môn</SelectItem>
                {uniqueSpecialties.map(specialty => (
                  <SelectItem key={specialty} value={specialty}>{specialty}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Content */}
        <PermissionGuard module="employees" action="view">
          {!selectedBranch ? (
            <div className="text-center py-12">
              <p className="text-slate-500">Vui lòng chọn chi nhánh để xem danh sách nhân viên</p>
            </div>
          ) : (
            <>
              <EmployeeList
                employees={paginatedEmployees}
                onEditEmployee={(emp) => {setEditingEmployee(emp); setShowEmployeeForm(true);}}
                onViewEmployee={setSelectedEmployee}
                onDeleteEmployee={handleDeleteEmployee}
                isLoading={isLoading}
              />
              
              <Pagination
                currentPage={currentPage}
                totalItems={filteredEmployees.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                itemsPerPageOptions={[8, 12, 24, 48]}
              />
            </>
          )}
        </PermissionGuard>

        {/* Employee Form */}
        {showEmployeeForm && (
          <PermissionGuard module="employees" action={editingEmployee ? 'update' : 'create'}>
            <EmployeeForm
              employee={editingEmployee}
              onSave={handleSaveEmployee}
              onCancel={() => { setShowEmployeeForm(false); setEditingEmployee(null); }}
            />
          </PermissionGuard>
        )}

        {/* Employee Profile Modal */}
        <EmployeeProfileModal
          employee={selectedEmployee}
          isOpen={!!selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
          onEdit={() => {
            setEditingEmployee(selectedEmployee);
            setShowEmployeeForm(true);
          }}
        />

        {/* Help text for CSV format */}
        {selectedBranch && (
          <div className="mt-8 p-4 bg-blue-50 border-l-4 border-blue-500 text-blue-800 rounded-r-lg">
            <p className="font-bold mb-2">Hướng dẫn nhập file CSV:</p>
            <p className="text-sm mb-2">File CSV cần có các cột theo thứ tự: <code>Tên nhân viên, Email, Số điện thoại, Chức vụ, Chuyên môn, Trạng thái</code></p>
            <p className="text-sm">
              • Chuyên môn: Ngăn cách bằng dấu ";" nếu có nhiều chuyên môn<br/>
              • Trạng thái: "Đang làm việc" hoặc "Nghỉ việc"<br/>
              • Tên nhân viên và Chức vụ là bắt buộc
            </p>
          </div>
        )}
      </div>
    </div>
  );
}