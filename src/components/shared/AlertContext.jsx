import React, { createContext, useState, useContext } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

const AlertContext = createContext();

export const useAlert = () => useContext(AlertContext);

const iconMap = {
  success: <CheckCircle className="w-6 h-6 text-green-500" />,
  error: <XCircle className="w-6 h-6 text-red-500" />,
  warning: <AlertTriangle className="w-6 h-6 text-yellow-500" />,
  info: <Info className="w-6 h-6 text-blue-500" />,
};

const titleColorMap = {
  success: 'text-green-600',
  error: 'text-red-600',
  warning: 'text-yellow-600',
  info: 'text-blue-600',
};

export const AlertProvider = ({ children }) => {
  const [alertConfig, setAlertConfig] = useState(null);

  const showAlert = ({ title, message, type = 'info' }) => {
    setAlertConfig({ title, message, type, isOpen: true });
  };

  const hideAlert = () => {
    setAlertConfig(null);
  };

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
      {alertConfig && (
        <Dialog open={alertConfig.isOpen} onOpenChange={hideAlert}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {iconMap[alertConfig.type]}
                <span className={titleColorMap[alertConfig.type]}>{alertConfig.title}</span>
              </DialogTitle>
            </DialogHeader>
            <div className="py-4 text-slate-700">{alertConfig.message}</div>
            <DialogFooter>
              <Button onClick={hideAlert}>Đã hiểu</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </AlertContext.Provider>
  );
};