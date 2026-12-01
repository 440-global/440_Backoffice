"use client";

import { Dialog, DialogPanel } from "@headlessui/react";
import { motion } from "framer-motion";
import { RiCloseFill } from "react-icons/ri";

type FilterDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  onApply: () => void;
  onReset?: () => void;
  title?: string;
  applyLabel?: string;
  activeCount?: number;
  children: React.ReactNode;
};

export default function FilterDrawer({
  isOpen,
  onClose,
  onApply,
  onReset,
  title = "Filters",
  applyLabel = "Apply filters",
  activeCount = 0,
  children,
}: FilterDrawerProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50 h-screen">
      <div className="fixed inset-0 bg-black/30" />
      <motion.div
        initial={{ opacity: 0, x: 100 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="fixed inset-0 flex md:justify-end justify-center items-center"
      >
        <DialogPanel className="w-[90%] md:w-1/4 h-[80vh] md:h-full bg-(--card) rounded-2xl md:rounded-l-2xl md:rounded-r-none flex flex-col">
          <div className="flex justify-between items-center p-4 border-b border-b-(--table-border)">
            <h1 className="text-xl font-bold">
              {title}
              {activeCount > 0 && (
                <span className="ml-2 text-sm font-normal opacity-60">
                  ({activeCount})
                </span>
              )}
            </h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="cursor-pointer"
            >
              <RiCloseFill size={24} />
            </button>
          </div>

          <div className="p-6 flex-1 overflow-y-auto">{children}</div>

          <div className="flex gap-3 p-4 border-t border-t-(--table-border)">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="flex-1 cursor-pointer rounded-lg border border-(--table-border) py-2"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onApply}
              className="flex-1 cursor-pointer rounded-lg bg-(--primary) py-2 text-white"
            >
              {applyLabel}
            </button>
          </div>
        </DialogPanel>
      </motion.div>
    </Dialog>
  );
}