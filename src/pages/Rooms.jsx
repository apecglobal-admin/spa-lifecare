import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Settings } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Room } from "@/api/entities";
import { RoomType } from "@/api/entities";

import RoomList from "../components/rooms/RoomList";
import RoomForm from "../components/rooms/RoomForm";
import RoomTypeList from "../components/room-types/RoomTypeList";
import RoomTypeForm from "../components/room-types/RoomTypeForm";
import { useBranch } from "../components/branch/BranchContext";
import { PermissionGuard } from "../components/auth/PermissionGuard";
import { useAlert } from "../components/shared/AlertContext";
import { Pagination } from "../components/ui/pagination";

export default function Rooms() {
  const { selectedBranch } = useBranch();
  const { showAlert } = useAlert();
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [filteredRooms, setFilteredRooms] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showRoomTypeForm, setShowRoomTypeForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [editingRoomType, setEditingRoomType] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterRoomType, setFilterRoomType] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("rooms");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [paginatedRooms, setPaginatedRooms] = useState([]);

  const loadData = useCallback(async () => {
    if (!selectedBranch && activeTab === "rooms") {
      setRooms([]);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    try {
      if (activeTab === "rooms") {
        const [roomsData, roomTypesData] = await Promise.all([
          Room.filter({ branch_id: selectedBranch.id }, '-created_date'),
          RoomType.list()
        ]);
        
        // Enrich rooms with room type information
        const enrichedRooms = roomsData.map(room => {
          const roomType = roomTypesData.find(rt => rt.id === room.room_type_id);
          return {
            ...room,
            room_type_name: roomType?.name || 'Không xác định',
            room_type_color: roomType?.color || '#64748b'
          };
        });
        
        setRooms(enrichedRooms);
        setRoomTypes(roomTypesData);
      } else {
        const roomTypesData = await RoomType.list();
        setRoomTypes(roomTypesData);
      }
    } catch (error) {
      console.error('Lỗi tải dữ liệu:', error);
      showAlert({ title: "Lỗi", message: "Không thể tải dữ liệu. Vui lòng thử lại.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch, activeTab, showAlert]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    filterRooms();
  }, [rooms, searchQuery, filterStatus, filterRoomType]);

  useEffect(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    setPaginatedRooms(filteredRooms.slice(startIndex, endIndex));
  }, [filteredRooms, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, filterRoomType]);

  const filterRooms = () => {
    let filtered = rooms;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(room =>
        room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        room.room_type_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by status
    if (filterStatus !== "all") {
      filtered = filtered.filter(room => room.status === filterStatus);
    }

    // Filter by room type
    if (filterRoomType !== "all") {
      filtered = filtered.filter(room => room.room_type_id === filterRoomType);
    }

    setFilteredRooms(filtered);
  };

  const handleSaveRoom = async (roomData) => {
    if (!selectedBranch) {
      showAlert({ title: "Lỗi", message: "Không có chi nhánh nào được chọn để lưu phòng.", type: "error" });
      return;
    }
    try {
      const dataToSave = { ...roomData, branch_id: selectedBranch.id };
      if (editingRoom) {
        await Room.update(editingRoom.id, dataToSave);
        showAlert({ title: "Thành công", message: "Đã cập nhật thông tin phòng!", type: "success" });
      } else {
        await Room.create(dataToSave);
        showAlert({ title: "Thành công", message: "Đã thêm phòng mới!", type: "success" });
      }
      
      setShowForm(false);
      setEditingRoom(null);
      loadData();
    } catch (error) {
      console.error('Lỗi lưu thông tin phòng:', error);
      showAlert({ title: "Lỗi", message: "Có lỗi xảy ra khi lưu thông tin phòng.", type: "error" });
    }
  };

  const handleSaveRoomType = async (roomTypeData) => {
    try {
      if (editingRoomType) {
        await RoomType.update(editingRoomType.id, roomTypeData);
        showAlert({ title: "Thành công", message: "Đã cập nhật loại phòng!", type: "success" });
      } else {
        await RoomType.create(roomTypeData);
        showAlert({ title: "Thành công", message: "Đã thêm loại phòng mới!", type: "success" });
      }
      
      setShowRoomTypeForm(false);
      setEditingRoomType(null);
      loadData();
    } catch (error) {
      console.error('Lỗi lưu loại phòng:', error);
      showAlert({ title: "Lỗi", message: "Có lỗi xảy ra khi lưu loại phòng.", type: "error" });
    }
  };

  const handleEditRoom = (room) => {
    setEditingRoom(room);
    setShowForm(true);
  };

  const handleDeleteRoom = async (roomId) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa phòng này?')) {
      try {
        await Room.delete(roomId);
        showAlert({ title: "Thành công", message: "Đã xóa phòng!", type: "success" });
        loadData();
      } catch (error) {
        console.error('Lỗi xóa phòng:', error);
        showAlert({ title: "Lỗi", message: "Không thể xóa phòng. Vui lòng thử lại.", type: "error" });
      }
    }
  };

  const handleDeleteRoomType = async (roomTypeId) => {
    // Check if room type is being used
    const isInUse = rooms.some(room => room.room_type_id === roomTypeId);
    if (isInUse) {
      showAlert({ title: "Lỗi", message: "Không thể xóa loại phòng này vì đang có phòng sử dụng.", type: "error" });
      return;
    }

    if (window.confirm('Bạn có chắc chắn muốn xóa loại phòng này?')) {
      try {
        await RoomType.delete(roomTypeId);
        showAlert({ title: "Thành công", message: "Đã xóa loại phòng!", type: "success" });
        loadData();
      } catch (error) {
        console.error('Lỗi xóa loại phòng:', error);
        showAlert({ title: "Lỗi", message: "Không thể xóa loại phòng. Vui lòng thử lại.", type: "error" });
      }
    }
  };

  const handleStatusChange = async (roomId, newStatus) => {
    try {
      const room = rooms.find(r => r.id === roomId);
      if (room) {
        await Room.update(roomId, { ...room, status: newStatus });
        showAlert({ title: "Thành công", message: "Đã cập nhật trạng thái phòng!", type: "success" });
        loadData();
      }
    } catch (error) {
      console.error('Lỗi cập nhật trạng thái phòng:', error);
      showAlert({ title: "Lỗi", message: "Không thể cập nhật trạng thái phòng.", type: "error" });
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Quản lý Phòng</h1>
            <p className="text-slate-600">
              Quản lý phòng và loại phòng - {selectedBranch?.name || 'Chưa chọn chi nhánh'}
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="rooms">Danh sách Phòng</TabsTrigger>
            <TabsTrigger value="room-types">Loại Phòng</TabsTrigger>
          </TabsList>

          <TabsContent value="rooms" className="space-y-6">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <PermissionGuard module="rooms" action="create">
                <Button 
                  onClick={() => setShowForm(true)}
                  className="bg-emerald-600 hover:bg-emerald-700"
                  disabled={!selectedBranch}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Thêm phòng
                </Button>
              </PermissionGuard>
            </div>

            {!selectedBranch ? (
              <div className="text-center py-12">
                <p className="text-slate-500">Vui lòng chọn chi nhánh để xem danh sách phòng</p>
              </div>
            ) : (
              <>
                {/* Search and Filter */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input
                      placeholder="Tìm phòng theo tên hoặc loại phòng..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Trạng thái" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả</SelectItem>
                        <SelectItem value="available">Còn trống chỗ</SelectItem>
                        <SelectItem value="maintenance">Bảo trì</SelectItem>
                        <SelectItem value="cleaning">Vệ sinh</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={filterRoomType} onValueChange={setFilterRoomType}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Loại phòng" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả loại</SelectItem>
                        {roomTypes.map(roomType => (
                          <SelectItem key={roomType.id} value={roomType.id}>
                            {roomType.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Room List */}
                <RoomList
                  rooms={paginatedRooms}
                  onEditRoom={handleEditRoom}
                  onDeleteRoom={handleDeleteRoom}
                  onStatusChange={handleStatusChange}
                  isLoading={isLoading}
                />

                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredRooms.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={setItemsPerPage}
                  itemsPerPageOptions={[8, 12, 24, 48]}
                />
              </>
            )}
          </TabsContent>

          <TabsContent value="room-types" className="space-y-6">
            <RoomTypeList
              roomTypes={roomTypes}
              onEdit={(roomType) => {
                setEditingRoomType(roomType);
                setShowRoomTypeForm(true);
              }}
              onDelete={handleDeleteRoomType}
              onAdd={() => {
                setEditingRoomType(null);
                setShowRoomTypeForm(true);
              }}
              isLoading={isLoading}
            />
          </TabsContent>
        </Tabs>

        {/* Room Form */}
        {showForm && (
          <PermissionGuard module="rooms" action={editingRoom ? 'update' : 'create'}>
            <RoomForm
              room={editingRoom}
              roomTypes={roomTypes}
              onSave={handleSaveRoom}
              onCancel={() => {
                setShowForm(false);
                setEditingRoom(null);
              }}
            />
          </PermissionGuard>
        )}

        {/* Room Type Form */}
        {showRoomTypeForm && (
          <PermissionGuard module="rooms" action={editingRoomType ? 'update' : 'create'}>
            <RoomTypeForm
              roomType={editingRoomType}
              onSave={handleSaveRoomType}
              onCancel={() => {
                setShowRoomTypeForm(false);
                setEditingRoomType(null);
              }}
            />
          </PermissionGuard>
        )}
      </div>
    </div>
  );
}