
import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search } from "lucide-react";
import { Transaction } from "@/api/entities";
import { CustomerPackage } from "@/api/entities"; // Import CustomerPackage
import { addDays, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, format } from 'date-fns';
import { vi } from 'date-fns/locale';

import TransactionList from "../components/financial/TransactionList";
import TransactionForm from "../components/financial/TransactionForm";
import FinancialStats from "../components/financial/FinancialStats";
import { useBranch } from "../components/branch/BranchContext";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { Pagination } from "../components/ui/pagination"; // Import Pagination component

export default function Financial() {
  const { selectedBranch } = useBranch();
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [timeFilter, setTimeFilter] = useState("current_month");
  const [customMonth, setCustomMonth] = useState('');
  const [customQuarter, setCustomQuarter] = useState('');
  const [customYear, setCustomYear] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [paginatedTransactions, setPaginatedTransactions] = useState([]);

  // Thêm các hàm tạo danh sách thời gian
  const generatePastMonths = () => {
    const months = [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    // Generate for current year and previous year
    for (let y = currentYear; y >= currentYear - 1; y--) {
      for (let m = 11; m >= 0; m--) {
        const date = new Date(y, m, 1);
        if (date <= now) { // Only include months up to the current one
          const value = format(date, 'yyyy-MM');
          const label = format(date, 'MMMM yyyy', { locale: vi });
          months.push({ value, label });
        }
      }
    }
    return months;
  };

  const generatePastQuarters = () => {
    const quarters = [];
    const now = new Date();
    const currentYear = now.getFullYear();

    // Generate for current year and previous year
    for (let y = currentYear; y >= currentYear - 1; y--) {
      for (let q = 4; q >= 1; q--) {
        // Approximate start date of quarter for comparison
        const quarterStartMonth = (q - 1) * 3;
        const quarterStartDate = new Date(y, quarterStartMonth, 1);
        if (quarterStartDate <= now) { // Only include quarters up to the current one
          const value = `${y}-Q${q}`;
          const label = `Quý ${q}/${y}`;
          quarters.push({ value, label });
        }
      }
    }
    return quarters;
  };

  const generatePastYears = () => {
    const years = [];
    const currentYear = new Date().getFullYear();
    years.push({ value: currentYear.toString(), label: `Năm ${currentYear}` });
    years.push({ value: (currentYear - 1).toString(), label: `Năm ${currentYear - 1}` });
    return years;
  };

  const getTimeRange = useCallback(() => {
    const now = new Date();
    
    switch (timeFilter) {
      case 'current_week':
        return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
      case 'current_month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'current_quarter':
        return { start: startOfQuarter(now), end: endOfQuarter(now) };
      case 'current_year':
        return { start: startOfYear(now), end: endOfYear(now) };
      case 'custom_month':
        if (customMonth) {
          const [year, month] = customMonth.split('-').map(Number);
          const date = new Date(year, month - 1, 1); // Month is 0-indexed in Date constructor
          return { start: startOfMonth(date), end: endOfMonth(date) };
        }
        return { start: null, end: null }; // Or default to current month if no customMonth selected
      case 'custom_quarter':
        if (customQuarter) {
          const [yearStr, quarterStr] = customQuarter.split('-Q');
          const year = Number(yearStr);
          const quarter = Number(quarterStr);
          const date = new Date(year, (quarter - 1) * 3, 1); // Get start month of quarter
          return { start: startOfQuarter(date), end: endOfQuarter(date) };
        }
        return { start: null, end: null }; // Or default to current quarter
      case 'custom_year':
        if (customYear) {
          const year = Number(customYear);
          const date = new Date(year, 0, 1);
          return { start: startOfYear(date), end: endOfYear(date) };
        }
        return { start: null, end: null }; // Or default to current year
      default:
        return { start: null, end: null }; // No filter or invalid filter
    }
  }, [timeFilter, customMonth, customQuarter, customYear]);

  const getTimeFilterLabel = () => {
    switch (timeFilter) {
      case 'current_week': return 'tuần này';
      case 'current_month': return 'tháng này';
      case 'current_quarter': return 'quý này';
      case 'current_year': return 'năm này';
      case 'custom_month':
        if (customMonth && customMonth.match(/^\d{4}-\d{2}$/)) {
          return `tháng ${format(new Date(customMonth + '-01'), 'MM/yyyy')}`;
        }
        return 'tháng này'; // Fallback
      case 'custom_quarter':
        if (customQuarter && customQuarter.match(/^\d{4}-Q[1-4]$/)) {
          const [year, quarter] = customQuarter.split('-Q');
          return `Q${quarter}/${year}`;
        }
        return 'quý này'; // Fallback
      case 'custom_year':
        return customYear ? `năm ${customYear}` : 'năm này'; // Fallback
      default: return 'tháng này'; // Default label
    }
  };

  const loadTransactions = useCallback(async () => {
    if (!selectedBranch) {
      setIsLoading(false);
      setTransactions([]);
      return;
    }
    setIsLoading(true);
    try {
      // Fetch both transactions and customer packages concurrently
      const [dbTransactions, customerPackages] = await Promise.all([
        Transaction.filter({ branch_id: selectedBranch.id }, '-transaction_date'),
        CustomerPackage.filter({ branch_id: selectedBranch.id }, '-purchase_date')
      ]);

      const allTransactions = [];

      // Add real transactions from the Transaction entity
      dbTransactions.forEach(t => {
        allTransactions.push({
          ...t,
          id: t.id, // Ensure id is explicitly set
          isRealTransaction: true, // Flag to identify real transaction records
        });
      });

      // Add package purchases that don't have a corresponding transaction record
      customerPackages.forEach(pkg => {
        // Check if a real transaction already exists for this package purchase
        const hasTransaction = dbTransactions.some(t =>
          t.package_id === pkg.id && t.transaction_type === 'package_purchase'
        );

        if (!hasTransaction) {
          allTransactions.push({
            id: `pkg-${pkg.id}`, // Create a unique pseudo-ID for derived package records
            customer_id: pkg.customer_id,
            customer_name: pkg.customer_name,
            package_id: pkg.id,
            transaction_type: 'package_purchase',
            amount: pkg.total_price, // Use total_price from package as the amount
            payment_method: 'N/A', // Not available directly from package data
            transaction_date: pkg.purchase_date,
            description: `Thanh toán mua gói ${pkg.package_name || 'không tên'}`,
            status: 'completed', // Assuming package purchases are completed by default
            branch_id: pkg.branch_id,
            isRealTransaction: false, // Flag to identify this as a derived record
          });
        }
      });
      
      // Sort all transactions by date descending to ensure consistent order
      allTransactions.sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date));

      console.log('Loaded combined transactions:', allTransactions); // Debug log
      setTransactions(allTransactions);

    } catch (error) {
      console.error('Lỗi tải danh sách giao dịch:', error);
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  useEffect(() => {
    let filtered = transactions;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(transaction =>
        transaction.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        transaction.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by transaction type
    if (filterType !== "all") {
      filtered = filtered.filter(transaction => transaction.transaction_type === filterType);
    }

    // Filter by time period
    const { start, end } = getTimeRange();
    
    if (start && end) {
      filtered = filtered.filter(transaction => {
        const txDate = new Date(transaction.transaction_date);
        return txDate >= start && txDate <= end;
      });
    }

    setFilteredTransactions(filtered);
  }, [transactions, searchQuery, filterType, timeFilter, customMonth, customQuarter, customYear, getTimeRange]);

  // Helper functions for start/end of day to ensure inclusive date range filtering
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
  const endOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);


  // Pagination logic: Slice filteredTransactions for the current page
  useEffect(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedTransactions(filteredTransactions.slice(startIndex, endIndex));
  }, [filteredTransactions, currentPage, itemsPerPage]);

  // Reset current page when filters or search query change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterType, timeFilter, customMonth, customQuarter, customYear]);

  const handleSaveTransaction = async (transactionData) => {
    if (!selectedBranch) {
      console.error('Không có chi nhánh nào được chọn để lưu giao dịch.');
      return;
    }
    // Prevent saving/updating derived transactions (e.g., from packages)
    if (editingTransaction && !editingTransaction.isRealTransaction) {
      console.warn("Không thể chỉnh sửa hoặc lưu giao dịch mua gói trực tiếp. Đây là dữ liệu tổng hợp.");
      setShowForm(false);
      setEditingTransaction(null);
      return;
    }

    try {
      const dataToSave = { ...transactionData, branch_id: selectedBranch.id };
      if (editingTransaction) {
        await Transaction.update(editingTransaction.id, dataToSave);
      } else {
        await Transaction.create(dataToSave);
      }
      
      setShowForm(false);
      setEditingTransaction(null);
      loadTransactions(); // Reload transactions after save/update
    } catch (error) {
      console.error('Lỗi lưu giao dịch:', error);
    }
  };

  const handleEditTransaction = (transaction) => {
    // Only allow editing if it's a real transaction record
    if (transaction.isRealTransaction) {
      setEditingTransaction(transaction);
      setShowForm(true);
    } else {
      console.warn("Không thể chỉnh sửa giao dịch mua gói trực tiếp. Đây là dữ liệu tổng hợp.");
    }
  };

  const handleDeleteTransaction = async (transactionId) => {
    // Find the transaction to determine if it's a real one before attempting deletion
    const transactionToDelete = transactions.find(t => t.id === transactionId);

    if (transactionToDelete && !transactionToDelete.isRealTransaction) {
      console.warn("Không thể xóa giao dịch mua gói trực tiếp. Đây là dữ liệu tổng hợp.");
      return;
    }

    try {
      await Transaction.delete(transactionId);
      loadTransactions(); // Reload transactions after deletion
    } catch (error) {
      console.error('Lỗi xóa giao dịch:', error);
    }
  };

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Quản lý Tài chính</h1>
            <p className="text-slate-600">
              Theo dõi giao dịch, hóa đơn và báo cáo doanh thu - {selectedBranch?.name || 'Chưa chọn chi nhánh'}
            </p>
          </div>
          <PermissionGuard module="financial" action="create">
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-emerald-600 hover:bg-emerald-700 w-full md:w-auto"
              disabled={!selectedBranch}
            >
              <Plus className="w-4 h-4 mr-2" />
              Thêm giao dịch
            </Button>
          </PermissionGuard>
        </div>

        {!selectedBranch ? (
          <div className="text-center py-12">
            <p className="text-slate-500">Vui lòng chọn chi nhánh để xem dữ liệu tài chính</p>
          </div>
        ) : (
          <>
            {/* Financial Stats */}
            <FinancialStats transactions={filteredTransactions} isLoading={isLoading} timeFilter={timeFilter} />

            {/* Bộ lọc thời gian */}
            <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
              <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
                <h3 className="font-medium text-slate-900 min-w-[120px]">Lọc theo thời gian:</h3>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={timeFilter === 'current_week' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_week'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Tuần này
                  </Button>
                  <Button
                    variant={timeFilter === 'current_month' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_month'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Tháng này
                  </Button>
                  <Button
                    variant={timeFilter === 'current_quarter' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_quarter'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Quý này
                  </Button>
                  <Button
                    variant={timeFilter === 'current_year' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => { setTimeFilter('current_year'); setCustomMonth(''); setCustomQuarter(''); setCustomYear(''); }}
                  >
                    Năm này
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Select value={timeFilter === 'custom_month' ? customMonth : ''} onValueChange={(value) => { setCustomMonth(value); setTimeFilter('custom_month'); setCustomQuarter(''); setCustomYear(''); }}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Chọn tháng" />
                    </SelectTrigger>
                    <SelectContent>
                      {generatePastMonths().map(month => (
                        <SelectItem key={month.value} value={month.value}>
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={timeFilter === 'custom_quarter' ? customQuarter : ''} onValueChange={(value) => { setCustomQuarter(value); setTimeFilter('custom_quarter'); setCustomMonth(''); setCustomYear(''); }}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Chọn quý" />
                    </SelectTrigger>
                    <SelectContent>
                      {generatePastQuarters().map(quarter => (
                        <SelectItem key={quarter.value} value={quarter.value}>
                          {quarter.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={timeFilter === 'custom_year' ? customYear : ''} onValueChange={(value) => { setCustomYear(value); setTimeFilter('custom_year'); setCustomMonth(''); setCustomQuarter(''); }}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Chọn năm" />
                    </SelectTrigger>
                    <SelectContent>
                      {generatePastYears().map(year => (
                        <SelectItem key={year.value} value={year.value}>
                          {year.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Tìm giao dịch theo khách hàng hoặc mô tả..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Loại giao dịch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="service_payment">Thanh toán Dịch vụ</SelectItem>
                    <SelectItem value="package_purchase">Mua gói</SelectItem>
                    <SelectItem value="payment">Thanh toán khác</SelectItem>
                    <SelectItem value="refund">Hoàn tiền</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Transaction List */}
            <TransactionList
              transactions={paginatedTransactions} // Pass paginated transactions
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              isLoading={isLoading}
            />

            {/* Pagination controls */}
            {!isLoading && (
              <Pagination
                currentPage={currentPage}
                totalItems={filteredTransactions.length} // Total items for pagination is the length of filtered transactions
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                itemsPerPageOptions={[10, 15, 30, 50]}
              />
            )}

            {/* Transaction Form */}
            {showForm && (
              <PermissionGuard module="financial" action={editingTransaction ? 'update' : 'create'}>
                <TransactionForm
                  transaction={editingTransaction}
                  onSave={handleSaveTransaction}
                  onCancel={() => {
                    setShowForm(false);
                    setEditingTransaction(null);
                  }}
                />
              </PermissionGuard>
            )}
          </>
        )}
      </div>
    </div>
  );
}
