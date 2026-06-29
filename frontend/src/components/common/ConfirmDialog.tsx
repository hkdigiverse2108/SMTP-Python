import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  title = 'Are you sure?',
  message,
  onConfirm,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel'
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="flex items-start space-x-3 mb-6">
        <div className="flex-shrink-0 flex h-10 w-10 items-center justify-center rounded-full bg-danger-bg text-danger">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-slate-500 mt-1">{message}</p>
        </div>
      </div>
      <div className="flex justify-end space-x-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="px-4 py-2 text-sm font-semibold text-white bg-danger rounded-lg hover:bg-red-700 transition"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
