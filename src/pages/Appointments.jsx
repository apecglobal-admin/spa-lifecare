
import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Calendar as CalendarIcon } from "lucide-react";
import { Appointment } from "@/api/entities";
import { Customer } from "@/api/entities";
import { Service } from "@/api/entities";
import { Employee } from "@/api/entities";
import { Room } from "@/api/entities";
import { Branch } from "@/api/entities";
import { CustomerPackage } from "@/api/entities";
import { Transaction } from "@/api/entities";
import { useBranch } from "../components/branch/BranchContext";
import { format, startOfMonth, endOfMonth, startOfDay, endOfDay } from "date-fns";
import { useAlert } from "../components/shared/AlertContext";

import AppointmentList from "../components/appointments/AppointmentList";
import AppointmentForm from "../components/appointments/AppointmentForm";
import AppointmentCalendar from "../components/appointments/AppointmentCalendar";
import CheckInModal from "../components/appointments/CheckInModal";
import DateRangePicker from "../components/ui/DateRangePicker";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { Pagination } from "../components/ui/pagination";
import AddServiceModal from "../components/appointments/AddServiceModal";

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export default function Appointments() {
  const { selectedBranch } = useBranch();
  const { showAlert } = useAlert();
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [viewMode, setViewMode] = useState("list");
  const [isLoading, setIsLoading] = useState(true);
  const [isDataReady, setIsDataReady] = useState(false);

  const [checkingInAppointment, setCheckingInAppointment] = useState(null);
  const [dateRange, setDateRange] = useState({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [paginatedAppointments, setPaginatedAppointments] = useState([]);
  const [addingServiceTo, setAddingServiceTo] = useState(null);

  // Helper function to decrement service quantity from a customer's package
  // This function is specifically for services being *completed* or auto-checked out
  const decrementPackageService = useCallback(async (service) => {
    if (!service.is_from_package || !service.customer_package_id) {
      return; // Not a package service, do nothing
    }

    try {
      const customerPackage = await CustomerPackage.get(service.customer_package_id);
      if (!customerPackage) {
        console.error(`Package with ID ${service.customer_package_id} not found.`);
        return;
      }

      const serviceIndex = customerPackage.services_remaining.findIndex(s => s.service_id === service.service_id);

      if (serviceIndex !== -1 && customerPackage.services_remaining[serviceIndex].remaining_quantity > 0) {
        const updatedServicesRemaining = [...customerPackage.services_remaining];
        updatedServicesRemaining[serviceIndex] = {
          ...updatedServicesRemaining[serviceIndex],
          remaining_quantity: updatedServicesRemaining[serviceIndex].remaining_quantity - 1,
        };
        
        // Add to usage history when service is completed
        const updatedUsageHistory = [
            ...(customerPackage.usage_history || []),
            {
                service_id: service.service_id,
                service_name: service.service_name,
                appointment_id: service.appointment_id, // This might need to be passed if service doesn't have it
                used_date: new Date().toISOString().split('T')[0],
                employee_name: service.employee_name,
                notes: `Hoàn thành dịch vụ '${service.service_name}' trong lịch hẹn.`
            }
        ];

        await CustomerPackage.update(customerPackage.id, {
          services_remaining: updatedServicesRemaining,
          usage_history: updatedUsageHistory
        });
        console.log(`Successfully decremented service '${service.service_name}' for package ID ${customerPackage.id}`);
      } else {
        console.warn(`Service '${service.service_name}' not found in package or quantity is already 0.`);
      }
    } catch (error) {
      console.error("Error decrementing package service quantity:", error);
      showAlert({ title: "Lỗi", message: "Không thể trừ lượt sử dụng dịch vụ từ gói. Vui lòng kiểm tra lại.", type: "error" });
    }
  }, [showAlert]);

  const loadData = useCallback(async () => {
    if (!selectedBranch) return;

    setIsLoading(true);
    setIsDataReady(false);
    console.log('Starting data load for branch:', selectedBranch.id);

    try {
      const branchFilter = { branch_id: selectedBranch.id };

      const [
        appointmentsData,
        customersData,
        servicesData,
        employeesData,
        roomsData,
        branchesData
      ] = await Promise.all([
        Appointment.filter(branchFilter, '-appointment_date'),
        Customer.list(),
        Service.list(),
        Employee.list(),
        Room.list(),
        Branch.list()
      ]);

      setAppointments(appointmentsData);
      setCustomers(customersData);
      setServices(servicesData);
      setEmployees(employeesData);
      setRooms(roomsData);
      setBranches(branchesData);

      console.log('All data loaded successfully');
      setIsDataReady(true);

    } catch (error) {
      console.error('Lỗi tải dữ liệu:', error);
      showAlert({ title: "Lỗi", message: "Không thể tải dữ liệu. Vui lòng thử lại.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch, showAlert]);

  // Auto-checkout function for appointments older than 24 hours
  const performAutoCheckout = useCallback(async () => {
    try {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago

      // Find appointments that are in_progress and started more than 24 hours ago
      const appointmentsToCheckout = appointments.filter(apt => {
        if (apt.status !== 'in_progress') return false;

        // Check if any service has been in progress for more than 24 hours
        const hasOldInProgressService = apt.services_performed?.some(service => {
          if (service.status !== 'in_progress' || !service.start_time) return false;
          const serviceStartTime = new Date(service.start_time);
          return serviceStartTime < yesterday;
        });

        return hasOldInProgressService;
      });

      // Auto-checkout these appointments
      for (const appointment of appointmentsToCheckout) {
        console.log(`Auto-checking out appointment ${appointment.id} for customer ${appointment.customer_name}`);

        const updatedServices = appointment.services_performed.map(s => {
          if (s.status === 'in_progress') {
            return { ...s, status: 'completed', end_time: new Date().toISOString() };
          }
          return s;
        });

        await Appointment.update(appointment.id, {
          status: 'completed',
          services_performed: updatedServices
        });

        // Decrement package for auto-completed services
        for (const service of updatedServices.filter(s => s.status === 'completed' && s.is_from_package)) {
            // Pass appointment ID to decrementPackageService for usage history
            await decrementPackageService({ ...service, appointment_id: appointment.id });
        }

        // Create transaction if total_price > 0 and no existing transaction
        const totalAmount = appointment.total_price || 0;
        if (totalAmount > 0) {
          const existingTransactions = await Transaction.filter({ appointment_id: appointment.id });
          if (existingTransactions.length === 0) {
            await Transaction.create({
              customer_id: appointment.customer_id,
              customer_name: appointment.customer_name,
              appointment_id: appointment.id,
              transaction_type: 'service_payment',
              amount: totalAmount,
              payment_method: 'cash',
              transaction_date: new Date().toISOString().split('T')[0],
              description: `Tự động thanh toán sau 24h - ${appointment.services_performed.length} dịch vụ`,
              status: 'completed',
              branch_id: selectedBranch.id
            });
          }
        }
      }

      if (appointmentsToCheckout.length > 0) {
        console.log(`Auto-checked out ${appointmentsToCheckout.length} appointments`);
        showAlert({
          title: "Thông báo",
          message: `Đã tự động checkout ${appointmentsToCheckout.length} lịch hẹn quá 24h`,
          type: "info"
        });
        loadData(); // Reload to show updated status
      }
    } catch (error) {
      console.error('Error in auto-checkout:', error);
    }
  }, [appointments, selectedBranch, showAlert, loadData, decrementPackageService]);

  useEffect(() => {
    if (selectedBranch) {
      loadData();
    }
  }, [selectedBranch, loadData]);

  // Run auto-checkout check when data loads and every 30 minutes
  useEffect(() => {
    if (appointments.length > 0) {
      performAutoCheckout();

      // Set up interval to check every 30 minutes
      const interval = setInterval(performAutoCheckout, 30 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [appointments, performAutoCheckout]);

  useEffect(() => {
    filterAppointments();
  }, [appointments, searchQuery, filterStatus, dateRange]);

  useEffect(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedAppointments(filteredAppointments.slice(startIndex, endIndex));
  }, [filteredAppointments, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, dateRange]);

  const filterAppointments = useCallback(() => {
    let filtered = appointments;

    if (dateRange && dateRange.from && dateRange.to) {
      filtered = filtered.filter(appointment => {
        const aptDate = new Date(appointment.appointment_date);
        const fromDate = startOfDay(new Date(dateRange.from));
        const toDate = endOfDay(new Date(dateRange.to));
        return aptDate >= fromDate && aptDate <= toDate;
      });
    }

    if (searchQuery) {
      filtered = filtered.filter(appointment =>
        appointment.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        appointment.services_performed?.some(s => s.service_name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        appointment.services_performed?.some(s => s.employee_name?.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter(appointment => appointment.status === filterStatus);
    }

    setFilteredAppointments(filtered);
  }, [appointments, searchQuery, filterStatus, dateRange]);

  // Function to get HH:MM from an ISO string or return as is if HH:MM
  const extractHHMM = (timeValue) => {
    if (!timeValue) return null;
    if (typeof timeValue === 'string' && timeValue.includes('T')) {
      return timeValue.split('T')[1]?.substring(0, 5); // Extracts "HH:MM" from "YYYY-MM-DDTHH:MM:SS.sssZ"
    }
    return timeValue; // Assumed to be "HH:MM" already or null
  };

  const handleSaveAppointment = async (appointmentData) => {
    try {
      const customer = customers.find(c => c.id === appointmentData.customer_id);
      const branch = branches.find(b => b.id === selectedBranch.id);

      if (!customer || !branch) {
        showAlert({ title: "Lỗi", message: "Thông tin khách hàng hoặc chi nhánh không hợp lệ.", type: "error" });
        return;
      }

      if (!appointmentData.services || appointmentData.services.length === 0) {
        showAlert({ title: "Lỗi", message: "Vui lòng chọn ít nhất một dịch vụ.", type: "error" });
        return;
      }
      
      const newApptStartTime = appointmentData.start_time || '09:00';
      const newApptEndTime = appointmentData.end_time || '10:00';

      const existingAppointments = appointments.filter(apt =>
        apt.customer_id === appointmentData.customer_id &&
        apt.appointment_date === appointmentData.appointment_date &&
        ['scheduled', 'confirmed', 'in_progress'].includes(apt.status) &&
        (!editingAppointment || apt.id !== editingAppointment.id)
      );

      const hasConflict = existingAppointments.some(apt => {
        const existingStartTimeStr = extractHHMM(apt.start_time) || "09:00";
        const existingEndTimeStr = extractHHMM(apt.end_time) || "10:00";
        return (newApptStartTime < existingEndTimeStr && newApptEndTime > existingStartTimeStr);
      });

      if (hasConflict) {
        showAlert({ title: "Lỗi", message: "Khách hàng đã có lịch hẹn khác trong khoảng thời gian này.", type: "error" });
        return;
      }
      
      const services_performed = appointmentData.services.map(s => ({
        service_id: s.service_id,
        service_name: s.service_name,
        price: s.price,
        discount_percentage: s.discount_percentage || 0,
        final_price: s.final_price,
        is_from_package: s.is_from_package || false,
        customer_package_id: s.customer_package_id || null,
        status: 'scheduled',
        start_time: null,
        end_time: null,
        employee_id: null,
        employee_name: null,
        room_id: null,
        room_name: null,
        commission_amount: 0,
        commission_rate: 0,
      }));

      const total_price = services_performed.reduce((sum, s) => sum + s.final_price, 0);

      const enhancedData = {
        customer_id: customer.id,
        customer_name: customer.name,
        appointment_date: appointmentData.appointment_date,
        start_time: appointmentData.start_time,
        end_time: appointmentData.end_time,
        status: 'scheduled',
        branch_id: branch.id,
        notes: appointmentData.notes || "",
        total_price: total_price,
        services_performed: services_performed
      };

      if (editingAppointment) {
        await Appointment.update(editingAppointment.id, enhancedData);
        showAlert({ title: "Thành công", message: "Đã cập nhật lịch hẹn thành công!", type: "success" });
      } else {
        await Appointment.create(enhancedData);
        showAlert({ title: "Thành công", message: "Đã tạo lịch hẹn mới thành công!", type: "success" });
      }

      setShowForm(false);
      setEditingAppointment(null);
      loadData();

    } catch (error) {
      console.error('Lỗi lưu lịch hẹn:', error);
      showAlert({ title: "Lỗi", message: "Không thể lưu lịch hẹn. Vui lòng thử lại.", type: "error" });
    }
  };

  const handleEditAppointment = (appointment) => {
    setEditingAppointment(appointment);
    setShowForm(true);
  };

  const handleDeleteAppointment = async (appointmentId) => {
    const oldAppointments = [...appointments];
    setAppointments(prev => prev.filter(a => a.id !== appointmentId));
    try {
      await Appointment.delete(appointmentId);
      showAlert({ title: "Thành công", message: "Đã xóa lịch hẹn thành công!", type: "success" });
    } catch (error) {
      console.error('Lỗi xóa lịch hẹn:', error);
      setAppointments(oldAppointments);
      showAlert({ title: "Lỗi", message: "Không thể xóa lịch hẹn. Vui lòng thử lại.", type: "error" });
    }
  };

  const handleStartCheckIn = (appointment) => {
    setCheckingInAppointment(appointment);
  };

  const handleConfirmCheckIn = async (appointmentId, employeeId, roomId, commissionAmount = 0, commissionRate = 0) => {
    const appointmentToUpdate = appointments.find(a => a.id === appointmentId);
    if (!appointmentToUpdate || !appointmentToUpdate.services_performed?.[0]) return;

    const employee = employees.find(e => e.id === employeeId);
    const room = rooms.find(r => r.id === roomId);

    if (!employee || !room) {
      showAlert({ title: "Lỗi", message: "Không tìm thấy nhân viên hoặc phòng hợp lệ.", type: "error" });
      return;
    }

    const isEmployeeBusy = appointments.some(apt =>
      apt.services_performed?.some(s => s.status === 'in_progress' && s.employee_id === employeeId && apt.id !== appointmentId)
    );
    if (isEmployeeBusy) {
      showAlert({ title: "Lỗi", message: `Nhân viên "${employee.name}" đang bận thực hiện một dịch vụ khác.`, type: "error" });
      return;
    }

    const updatedServices = JSON.parse(JSON.stringify(appointmentToUpdate.services_performed));

    const serviceIndexToUpdate = updatedServices.findIndex(s => s.status === 'scheduled' || s.status === 'pending');

    if (serviceIndexToUpdate !== -1) {
      updatedServices[serviceIndexToUpdate] = {
        ...updatedServices[serviceIndexToUpdate],
        employee_id: employeeId,
        employee_name: employee.name,
        room_id: roomId,
        room_name: room.name,
        status: 'in_progress',
        start_time: new Date().toISOString(),
        commission_amount: commissionAmount,
        commission_rate: commissionRate
      };
    } else {
      showAlert({ title: "Lỗi", message: "Không có dịch vụ nào để check-in trong lịch hẹn này.", type: "error" });
      return;
    }

    try {
      await Appointment.update(appointmentId, {
        services_performed: updatedServices,
        status: 'in_progress'
      });

      loadData();
      setCheckingInAppointment(null);
      showAlert({ title: "Thành công", message: "Đã check-in dịch vụ thành công!", type: "success" });
    } catch (error) {
      console.error('Lỗi check-in:', error);
      showAlert({ title: "Lỗi", message: "Không thể check-in dịch vụ. Vui lòng thử lại.", type: "error" });
    }
  };

  const handleAddService = async (appointmentId, newServiceData) => {
    // Wrap the single new service data into an array to match the outline's logic
    const servicesToAdd = [newServiceData]; 

    if (!Array.isArray(servicesToAdd) || servicesToAdd.length === 0) {
      showAlert({ title: "Lỗi", message: "Không có dịch vụ nào để thêm.", type: "error" });
      return;
    }

    try {
      // Find the appointment using the provided appointmentId
      const appointment = appointments.find(a => a.id === appointmentId);
      if (!appointment) {
        showAlert({ title: "Lỗi", message: "Không tìm thấy lịch hẹn.", type: "error" });
        return;
      }

      // Add new services to the existing services_performed array
      const updatedServicesPerformed = [...(appointment.services_performed || []), ...servicesToAdd];
      
      // Calculate new totals based on all services performed and added
      const newTotalPrice = updatedServicesPerformed.reduce((sum, service) => sum + (service.final_price || 0), 0);
      const newTotalCommission = updatedServicesPerformed.reduce((sum, service) => sum + (service.commission_amount || 0), 0);

      // Update package usage for package services immediately upon addition (as they are considered 'in_progress' from AddServiceModal)
      for (const service of servicesToAdd) {
        if (service.is_from_package && service.customer_package_id) {
          try {
            const customerPackage = await CustomerPackage.get(service.customer_package_id);
            if (customerPackage) {
              const serviceIndex = customerPackage.services_remaining.findIndex(s => s.service_id === service.service_id);
              if (serviceIndex !== -1 && customerPackage.services_remaining[serviceIndex].remaining_quantity > 0) {
                const updatedServicesRemaining = [...customerPackage.services_remaining];
                updatedServicesRemaining[serviceIndex] = {
                  ...updatedServicesRemaining[serviceIndex],
                  remaining_quantity: Math.max(0, updatedServicesRemaining[serviceIndex].remaining_quantity - 1)
                };

                const updatedUsageHistory = [
                  ...(customerPackage.usage_history || []),
                  {
                    service_id: service.service_id,
                    service_name: service.service_name,
                    appointment_id: appointment.id,
                    used_date: new Date().toISOString().split('T')[0], // Use current date for usage
                    employee_name: service.employee_name || 'N/A', // Employee name might be set in modal
                    notes: `Sử dụng dịch vụ '${service.service_name}' trong lịch hẹn`
                  }
                ];

                await CustomerPackage.update(service.customer_package_id, {
                  services_remaining: updatedServicesRemaining,
                  usage_history: updatedUsageHistory
                });
                showAlert({ title: "Thành công", message: `Đã trừ lượt sử dụng dịch vụ '${service.service_name}' từ gói.`, type: "success" });
              } else {
                console.warn(`Service '${service.service_name}' not found in package or quantity is already 0.`);
              }
            }
          } catch (error) {
            console.error('Error updating package usage:', error);
            showAlert({ title: "Lỗi", message: `Không thể trừ lượt sử dụng dịch vụ '${service.service_name}' từ gói. Vui lòng kiểm tra lại.`, type: "error" });
          }
        }
      }

      // Update the appointment in the database
      await Appointment.update(appointment.id, {
        services_performed: updatedServicesPerformed,
        total_price: newTotalPrice,
        total_commission: newTotalCommission,
        status: 'in_progress' // Assuming adding a service means the appointment is in progress
      });

      showAlert({ 
        title: "Thành công", 
        message: `Đã thêm ${servicesToAdd.length} dịch vụ vào lịch hẹn.`, 
        type: "success" 
      });

      loadData(); // Reload to reflect changes
      setAddingServiceTo(null); // Close the modal
    } catch (error) {
      console.error('Error adding services to appointment:', error);
      showAlert({ title: "Lỗi", message: "Không thể thêm dịch vụ. Vui lòng thử lại.", type: "error" });
    }
  };

  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      const appointment = appointments.find(a => a.id === appointmentId);
      if (!appointment) return;

      const updates = { status: newStatus };

      if (newStatus === 'completed') {
        const servicesToComplete = appointment.services_performed.filter(s =>
          ['in_progress', 'scheduled', 'pending'].includes(s.status)
        );

        // Decrement package for each service being completed
        for (const service of servicesToComplete) {
          // Pass appointment ID to decrementPackageService for usage history
          await decrementPackageService({ ...service, appointment_id: appointment.id });
        }

        const updatedServices = appointment.services_performed.map(s => {
          if (['in_progress', 'scheduled', 'pending'].includes(s.status)) {
            return { ...s, status: 'completed', end_time: new Date().toISOString() };
          }
          return s;
        });
        updates.services_performed = updatedServices;

        const totalAmount = appointment.total_price || 0;
        if (totalAmount > 0) {
          const existingTransactions = await Transaction.filter({ appointment_id: appointmentId });
          if (existingTransactions.length === 0) {
            await Transaction.create({
              customer_id: appointment.customer_id,
              customer_name: appointment.customer_name,
              appointment_id: appointmentId,
              transaction_type: 'service_payment',
              amount: totalAmount,
              payment_method: 'cash',
              transaction_date: new Date().toISOString().split('T')[0],
              description: `Thanh toán cho ${appointment.services_performed.length} dịch vụ`,
              status: 'completed',
              branch_id: selectedBranch.id
            });
          }
        }
      } else if (newStatus === 'cancelled' || newStatus === 'no_show') {
        const updatedServices = appointment.services_performed.map(s => ({ ...s, status: newStatus }));
        updates.services_performed = updatedServices;
      }

      await Appointment.update(appointmentId, updates);
      loadData();
      showAlert({ title: "Thành công", message: `Đã cập nhật trạng thái lịch hẹn thành ${newStatus}!`, type: "success" });
    } catch (error) {
      console.error('Lỗi cập nhật trạng thái lịch hẹn:', error);
      showAlert({ title: "Lỗi", message: "Không thể cập nhật trạng thái lịch hẹn. Vui lòng thử lại.", type: "error" });
    }
  };

  if (!selectedBranch) {
    return (
      <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
        <div className="max-w-7xl mx-auto text-center py-12">
          <p className="text-slate-500">Vui lòng chọn chi nhánh để xem lịch hẹn</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Quản lý Lịch hẹn</h1>
            <p className="text-slate-600">Xem, tạo và quản lý lịch hẹn của khách hàng - {selectedBranch.name}</p>
            {isLoading && (
              <p className="text-sm text-amber-600 mt-1">
                Đang tải dữ liệu...
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              onClick={() => setViewMode("list")}
            >
              Danh sách
            </Button>
            <Button
              variant={viewMode === "calendar" ? "default" : "outline"}
              onClick={() => setViewMode("calendar")}
            >
              <CalendarIcon className="w-4 h-4 mr-2" />
              Lịch
            </Button>
            <PermissionGuard module="appointments" action="create">
              <Button
                onClick={() => setShowForm(true)}
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={!isDataReady}
              >
                <Plus className="w-4 h-4 mr-2" />
                Đặt lịch
              </Button>
            </PermissionGuard>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <Input
              placeholder="Tìm lịch hẹn theo khách hàng, dịch vụ hoặc nhân viên..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              disabled={isLoading}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2 items-center">
            <DateRangePicker date={dateRange} onDateChange={setDateRange} disabled={isLoading} />
            <Select value={filterStatus} onValueChange={setFilterStatus} disabled={isLoading}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="scheduled">Đã lên lịch</SelectItem>
                <SelectItem value="confirmed">Đã xác nhận</SelectItem>
                <SelectItem value="in_progress">Đang thực hiện</SelectItem>
                <SelectItem value="completed">Hoàn thành</SelectItem>
                <SelectItem value="cancelled">Đã hủy</SelectItem>
                <SelectItem value="no_show">Không đến</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {viewMode === "list" ? (
          <>
            <AppointmentList
              appointments={paginatedAppointments}
              onEditAppointment={handleEditAppointment}
              onDeleteAppointment={handleDeleteAppointment}
              onStatusChange={handleStatusChange}
              onCheckIn={handleStartCheckIn}
              onAddService={(apt) => setAddingServiceTo(apt)}
              isLoading={isLoading}
            />

            {!isLoading && (
              <Pagination
                currentPage={currentPage}
                totalItems={filteredAppointments.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
                itemsPerPageOptions={[10, 15, 30, 50]}
              />
            )}
          </>
        ) : (
          <AppointmentCalendar
            appointments={filteredAppointments}
            onEditAppointment={handleEditAppointment}
            isLoading={isLoading}
          />
        )}

        {showForm && isDataReady && (
          <PermissionGuard module="appointments" action={editingAppointment ? 'update' : 'create'}>
            <AppointmentForm
              appointment={editingAppointment}
              customers={customers}
              services={services}
              onSave={handleSaveAppointment}
              onCancel={() => {
                setShowForm(false);
                setEditingAppointment(null);
              }}
            />
          </PermissionGuard>
        )}

        {checkingInAppointment && (
          <PermissionGuard module="appointments" action="checkin">
            <CheckInModal
              appointment={checkingInAppointment}
              employees={employees.filter(e => e.is_active && e.branch_id === selectedBranch.id)}
              rooms={rooms.filter(r => r.is_active && r.branch_id === selectedBranch.id)}
              appointments={appointments}
              onConfirm={handleConfirmCheckIn}
              onCancel={() => setCheckingInAppointment(null)}
            />
          </PermissionGuard>
        )}

        {addingServiceTo && (
          <PermissionGuard module="appointments" action="create">
            <AddServiceModal
              appointment={addingServiceTo}
              services={services}
              employees={employees.filter(e => e.is_active && e.branch_id === selectedBranch.id)}
              rooms={rooms.filter(r => r.is_active && r.branch_id === selectedBranch.id)}
              customers={customers}
              // The AddServiceModal likely sends back a single service object (newServiceData)
              // This component's handleAddService is adapted to receive this and treat it as an array of one
              onSave={handleAddService} 
              isOpen={!!addingServiceTo}
              onClose={() => setAddingServiceTo(null)}
            />
          </PermissionGuard>
        )}
      </div>
    </div>
  );
}
