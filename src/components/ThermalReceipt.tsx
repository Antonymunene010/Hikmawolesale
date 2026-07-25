"use client";

import React from "react";
import { formatCurrency, formatDate } from "@/lib/utils";

interface ThermalReceiptProps {
  order: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    orderType: string;
    paymentMethod: string;
    paymentStatus: string;
    totalAmount: number;
    amountPaid: number;
    notes?: string | null;
    createdAt: Date | string;
    items: Array<{
      productName: string;
      unit: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }>;
  };
}

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({ order }) => {
  const isSplit = order.paymentMethod === "SPLIT";
  const isCredit = order.paymentMethod === "CREDIT";
  const creditBalance = (isSplit || isCredit) ? Math.max(0, order.totalAmount - order.amountPaid) : 0;

  return (
    <div className="thermal-receipt bg-white text-black font-mono text-[11px] p-2 max-w-[80mm] mx-auto border border-dashed border-gray-300">
      {/* Header */}
      <div className="text-center border-b border-black pb-2 mb-2">
        <h1 className="font-bold text-sm tracking-wider uppercase">HIKMA WHOLESALERS</h1>
        <p className="text-[10px] font-semibold">TEL: 0116261116</p>
        <p className="text-[9px]">Lamu Town, Kenya</p>
        <p className="text-[9px]">Wholesale Goods & Distributing</p>
      </div>

      {/* Order Info */}
      <div className="border-b border-black pb-2 mb-2 text-[10px]">
        <div className="flex justify-between">
          <span>RECEIPT #:</span>
          <span className="font-bold">{order.orderNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>DATE:</span>
          <span>{formatDate(order.createdAt)}</span>
        </div>
        <div className="flex justify-between">
          <span>CUSTOMER:</span>
          <span className="font-bold uppercase truncate max-w-[120px]">{order.customerName}</span>
        </div>
        <div className="flex justify-between">
          <span>PHONE:</span>
          <span>{order.customerPhone}</span>
        </div>
        <div className="flex justify-between">
          <span>TYPE:</span>
          <span className="uppercase font-semibold">{order.orderType === "PHONE" ? "PHONE ORDER" : "WALK-IN"}</span>
        </div>
      </div>

      {/* Items Table */}
      <table className="w-full text-left text-[10px] mb-2 border-b border-black pb-2">
        <thead>
          <tr className="border-b border-black">
            <th className="py-1">ITEM</th>
            <th className="py-1 text-center">QTY</th>
            <th className="py-1 text-right">PRICE</th>
            <th className="py-1 text-right">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, idx) => (
            <tr key={idx} className="border-b border-gray-200">
              <td className="py-1 pr-1 font-semibold leading-tight">
                {item.productName} ({item.unit})
              </td>
              <td className="py-1 text-center font-bold">{item.quantity}</td>
              <td className="py-1 text-right">{item.unitPrice.toLocaleString()}</td>
              <td className="py-1 text-right font-bold">{item.totalPrice.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals & Payment Breakdown */}
      <div className="space-y-1 border-b border-black pb-2 mb-2 text-[11px]">
        <div className="flex justify-between font-bold text-xs">
          <span>TOTAL AMOUNT:</span>
          <span>{formatCurrency(order.totalAmount)}</span>
        </div>

        {/* Split Payment Breakdown */}
        {isSplit && order.amountPaid > 0 && (
          <>
            <div className="flex justify-between text-[10px] font-semibold">
              <span>CASH PAID:</span>
              <span>{formatCurrency(order.amountPaid)}</span>
            </div>
            <div className="flex justify-between text-[10px] font-bold">
              <span>CREDIT BALANCE:</span>
              <span>{formatCurrency(creditBalance)}</span>
            </div>
          </>
        )}

        {/* Credit with Deposit Breakdown */}
        {isCredit && order.amountPaid > 0 && (
          <>
            <div className="flex justify-between text-[10px] font-semibold">
              <span>UPFRONT DEPOSIT:</span>
              <span>{formatCurrency(order.amountPaid)}</span>
            </div>
            <div className="flex justify-between text-[10px] font-bold">
              <span>NET CREDIT ADDED:</span>
              <span>{formatCurrency(creditBalance)}</span>
            </div>
          </>
        )}

        {/* Full credit with no deposit */}
        {isCredit && order.amountPaid === 0 && (
          <div className="flex justify-between text-[10px] font-bold">
            <span>FULL CREDIT:</span>
            <span>{formatCurrency(order.totalAmount)}</span>
          </div>
        )}

        <div className="flex justify-between text-[10px]">
          <span>PAYMENT METHOD:</span>
          <span className="font-bold uppercase">
            {isSplit ? "CASH + CREDIT" : order.paymentMethod}
          </span>
        </div>
        <div className="flex justify-between text-[10px]">
          <span>PAYMENT STATUS:</span>
          <span className="font-bold uppercase">{order.paymentStatus}</span>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center pt-1 text-[9px] space-y-1">
        <p className="font-bold uppercase">*** STORE COPY & PICKING TICKET ***</p>
        <p>Deliver to: Warehouse / Store Staff</p>
        <p className="italic">Asante kwa biashara. Karibu tena!</p>
        <p className="text-[8px] text-gray-500">Hikma Systems • 0116261116</p>
      </div>
    </div>
  );
};
