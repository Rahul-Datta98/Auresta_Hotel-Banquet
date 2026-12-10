import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Minus,
  Package,
  Plus,
  Truck,
} from 'lucide-react';
import { InventoryDepartment } from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import { calculateInventoryValuation, formatINR } from '../../utils/hotelLogic';

const DEPARTMENTS: InventoryDepartment[] = [
  'Kitchen',
  'Bar',
  'Housekeeping',
  'Engineering',
  'Banquet',
];

export function MaterialsProcurement() {
  const {
    state,
    updateInventoryStock,
    addInventoryItem,
    addVendor,
    createPurchaseOrder,
    updatePoStatus,
    receivePurchaseOrderGrn,
  } = useAurestaStore();

  const [tab, setTab] = useState<'stock' | 'pos' | 'vendors'>('stock');
  const [deptFilter, setDeptFilter] = useState<'All' | InventoryDepartment>('All');
  const [toast, setToast] = useState<string | null>(null);

  // Add SKU form
  const [skuCode, setSkuCode] = useState('');
  const [skuName, setSkuName] = useState('');
  const [skuDept, setSkuDept] = useState<InventoryDepartment>('Kitchen');
  const [skuStock, setSkuStock] = useState('20');
  const [skuUnit, setSkuUnit] = useState('kg');
  const [skuCost, setSkuCost] = useState('250');
  const [skuReorder, setSkuReorder] = useState('10');

  // Create PO form
  const [poVendorId, setPoVendorId] = useState(state.vendors[0]?.id ?? '');
  const [poItemId, setPoItemId] = useState(state.inventory[0]?.id ?? '');
  const [poQty, setPoQty] = useState('15');
  const [poExpectedDate, setPoExpectedDate] = useState(state.businessDate);

  // Add Vendor form
  const [venName, setVenName] = useState('');
  const [venCategory, setVenCategory] = useState<InventoryDepartment>('Kitchen');
  const [venContact, setVenContact] = useState('');
  const [venPhone, setVenPhone] = useState('');
  const [venEmail, setVenEmail] = useState('');
  const [venGstin, setVenGstin] = useState('');
  const [venCity, setVenCity] = useState('Agartala, Tripura');
  const [venCreditDays, setVenCreditDays] = useState('30');

  const valuation = useMemo(
    () => calculateInventoryValuation(state.inventory),
    [state.inventory]
  );

  const filteredStock = useMemo(
    () =>
      deptFilter === 'All'
        ? state.inventory
        : state.inventory.filter((i) => i.department === deptFilter),
    [state.inventory, deptFilter]
  );

  const handleAddSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skuCode.trim() || !skuName.trim()) return;
    addInventoryItem({
      sku: skuCode.trim().toUpperCase(),
      name: skuName.trim(),
      department: skuDept,
      stock: Math.max(0, Number(skuStock) || 0),
      unit: skuUnit.trim() || 'pcs',
      unitCost: Math.max(1, Number(skuCost) || 0),
      reorderLevel: Math.max(1, Number(skuReorder) || 1),
      vendorId: state.vendors[0]?.id,
    });
    setToast(`Added SKU ${skuCode.trim().toUpperCase()} (${skuName.trim()}) to ${skuDept} Store`);
    setSkuCode('');
    setSkuName('');
  };

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(poQty);
    if (!poVendorId || !poItemId || !Number.isFinite(qty) || qty <= 0) return;
    const created = createPurchaseOrder({
      vendorId: poVendorId,
      inventoryItemId: poItemId,
      quantity: qty,
      expectedDate: poExpectedDate,
    });
    if (created) {
      setToast(`Issued Purchase Order ${created.poNumber} (${formatINR(created.grandTotal)})`);
    }
  };

  const handleReceiveGrn = (poId: string, poNumber: string) => {
    receivePurchaseOrderGrn(poId);
    setToast(
      `GRN Posted for ${poNumber} — Store stock incremented & Vendor AP recorded in Finance Ledger!`
    );
  };

  const handleAddVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!venName.trim() || !venContact.trim() || !venGstin.trim()) return;
    addVendor({
      name: venName.trim(),
      category: venCategory,
      contactPerson: venContact.trim(),
      phone: venPhone.trim() || '+91 98620 00000',
      email: venEmail.trim() || 'vendor@supplier.in',
      gstin: venGstin.trim().toUpperCase(),
      city: venCity.trim() || 'Agartala, Tripura',
      creditDays: Math.max(0, Number(venCreditDays) || 15),
      rating: 4.7,
    });
    setToast(`Onboarded Vendor ${venName.trim()} (GSTIN: ${venGstin.trim().toUpperCase()})`);
    setVenName('');
    setVenContact('');
    setVenPhone('');
    setVenEmail('');
    setVenGstin('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            FX Material Management · Central Stores, PO &amp; GRN
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            Inventory Valuation, Purchase Orders &amp; Vendor Directory
          </h2>
        </div>

        <div className="flex items-center gap-2 bg-[#141416] p-1 border border-[#C8A24A]/25">
          <button
            type="button"
            onClick={() => setTab('stock')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'stock'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Stock Ledger ({valuation.skuCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('pos')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'pos'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            POs &amp; GRN ({state.purchaseOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('vendors')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'vendors'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Vendors ({state.vendors.length})
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#141416] border border-[#C8A24A]/25 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
            Central Store Valuation
          </p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {formatINR(valuation.totalValuation)}
          </p>
        </div>
        <div className="bg-[#141416] border border-amber-500/25 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-amber-400">
            Below Reorder Par
          </p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {valuation.lowStockCount} SKUs
          </p>
        </div>
        <div className="bg-[#141416] border border-white/10 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#F8F5F0]/55">
            Pending GRN POs
          </p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {state.purchaseOrders.filter((p) => p.status !== 'Received (GRN)').length}
          </p>
        </div>
        <div className="bg-[#141416] border border-white/10 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#F8F5F0]/55">
            Approved Suppliers
          </p>
          <p className="font-serif text-3xl text-[#E6CA7E] mt-1 tabular-nums">
            {state.vendors.length}
          </p>
        </div>
      </div>

      {/* TAB 1: STOCK LEDGER */}
      {tab === 'stock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap gap-2">
              {(['All', ...DEPARTMENTS] as const).map((dep) => (
                <button
                  key={dep}
                  type="button"
                  onClick={() => setDeptFilter(dep)}
                  className={`px-3 py-1.5 text-xs border ${
                    deptFilter === dep
                      ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                      : 'bg-[#141416] text-[#F8F5F0]/75 border-white/15'
                  }`}
                >
                  {dep}
                </button>
              ))}
            </div>

            <div className="bg-[#141416] border border-[#C8A24A]/20 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0A0A0B] text-[#F8F5F0]/55 uppercase tracking-wider">
                    <th className="p-3.5">SKU &amp; Item</th>
                    <th className="p-3.5">Dept</th>
                    <th className="p-3.5 text-right">Stock</th>
                    <th className="p-3.5 text-right">Unit Cost</th>
                    <th className="p-3.5 text-right">Value</th>
                    <th className="p-3.5 text-right">Issue / In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 tabular-nums">
                  {filteredStock.map((item) => {
                    const isLow = item.stock <= item.reorderLevel;
                    return (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="p-3.5">
                          <p className="text-sm font-medium text-[#F8F5F0]">{item.name}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                            <span className="font-mono text-[#E6CA7E]">{item.sku}</span>
                            {isLow && (
                              <span className="inline-flex items-center gap-1 text-amber-400">
                                <AlertTriangle className="w-3 h-3" /> Reorder &le; {item.reorderLevel}{' '}
                                {item.unit}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5 text-[#F8F5F0]/65">{item.department}</td>
                        <td className="p-3.5 text-right font-mono text-[#F8F5F0]">
                          {item.stock} {item.unit}
                        </td>
                        <td className="p-3.5 text-right font-mono text-[#F8F5F0]/70">
                          {formatINR(item.unitCost)}
                        </td>
                        <td className="p-3.5 text-right font-mono text-[#C8A24A]">
                          {formatINR(item.stock * item.unitCost)}
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateInventoryStock(item.id, -1)}
                              aria-label={`Issue 1 ${item.name}`}
                              className="p-1.5 bg-[#0A0A0B] border border-white/15 hover:border-[#C8A24A]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateInventoryStock(item.id, 5)}
                              aria-label={`Restock 5 ${item.name}`}
                              className="p-1.5 bg-[#0A0A0B] border border-white/15 hover:border-[#C8A24A]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add New SKU Form */}
          <form
            onSubmit={handleAddSku}
            className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/25 p-5 space-y-3.5 text-xs"
          >
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A]">
              Add New Store SKU
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">SKU Code *</label>
                <input
                  type="text"
                  required
                  placeholder="KIT-GHEE-09"
                  value={skuCode}
                  onChange={(e) => setSkuCode(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Department</label>
                <select
                  value={skuDept}
                  onChange={(e) => setSkuDept(e.target.value as InventoryDepartment)}
                  className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Item Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. A2 Bilona Clarified Cow Ghee"
                value={skuName}
                onChange={(e) => setSkuName(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Opening Stock</label>
                <input
                  type="number"
                  value={skuStock}
                  onChange={(e) => setSkuStock(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Unit (kg/pcs/L)</label>
                <input
                  type="text"
                  value={skuUnit}
                  onChange={(e) => setSkuUnit(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Unit Cost ₹</label>
                <input
                  type="number"
                  value={skuCost}
                  onChange={(e) => setSkuCost(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Reorder Par</label>
                <input
                  type="number"
                  value={skuReorder}
                  onChange={(e) => setSkuReorder(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
            >
              Add SKU to Store Ledger
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: PURCHASE ORDERS & GRN */}
      {tab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreatePo}
            className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/25 p-5 space-y-3.5 text-xs"
          >
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A]">
              Issue New Purchase Order (PO)
            </p>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Supplier / Vendor</label>
              <select
                value={poVendorId}
                onChange={(e) => setPoVendorId(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              >
                {state.vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.category})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Material / SKU</label>
              <select
                value={poItemId}
                onChange={(e) => setPoItemId(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              >
                {state.inventory.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({formatINR(i.unitCost)}/{i.unit})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Order Qty</label>
                <input
                  type="number"
                  min={1}
                  value={poQty}
                  onChange={(e) => setPoQty(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Expected Delivery</label>
                <input
                  type="date"
                  value={poExpectedDate}
                  onChange={(e) => setPoExpectedDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
            </div>
            <button
              type="submit"
              data-testid="create-po-btn"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
            >
              Generate Approved PO
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3.5">
            {state.purchaseOrders.map((po) => (
              <div
                key={po.id}
                className="bg-[#141416] border border-white/10 p-5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-[#C8A24A]">
                        {po.poNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] uppercase tracking-wider border ${
                          po.status === 'Received (GRN)'
                            ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                            : po.status === 'Approved'
                              ? 'bg-sky-950/60 border-sky-400/45 text-sky-300'
                              : 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                        }`}
                      >
                        {po.status}
                      </span>
                      {po.grnNumber && (
                        <span className="font-mono text-[10px] text-emerald-400">
                          {po.grnNumber}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#F8F5F0] mt-1">{po.vendorName}</p>
                    <p className="text-[#F8F5F0]/50">
                      Dept: {po.department} · Issued: {po.createdAt} · Expected: {po.expectedDate}
                    </p>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="font-mono text-base font-semibold text-[#F8F5F0]">
                      {formatINR(po.grandTotal)}
                    </p>
                    <p className="text-[10px] text-[#F8F5F0]/50">
                      Incl. GST {formatINR(po.gstAmount)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  {po.items.map((it) => (
                    <div
                      key={it.inventoryItemId}
                      className="flex justify-between text-[#F8F5F0]/80 tabular-nums"
                    >
                      <span>
                        {it.quantity} {it.unit} × {it.itemName} (@ {formatINR(it.unitCost)})
                      </span>
                      <span className="font-mono">{formatINR(it.total)}</span>
                    </div>
                  ))}
                </div>

                {po.status !== 'Received (GRN)' && (
                  <div className="pt-2 border-t border-white/10 flex flex-wrap justify-end gap-2">
                    {po.status === 'Draft' && (
                      <button
                        type="button"
                        onClick={() => updatePoStatus(po.id, 'Approved')}
                        className="px-3.5 py-2 border border-sky-400/45 text-sky-300 hover:bg-sky-950/50 uppercase tracking-wider font-semibold"
                      >
                        Approve PO
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid={`receive-grn-${po.poNumber}`}
                      onClick={() => handleReceiveGrn(po.id, po.poNumber)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white uppercase tracking-wider font-semibold"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      Receive GRN &amp; Post to Stock + AP
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: VENDOR DIRECTORY */}
      {tab === 'vendors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddVendor}
            className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/25 p-5 space-y-3 text-xs"
          >
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A]">
              Onboard New Supplier
            </p>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Vendor Company Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Agartala Fine Dairy & Artisanal Cheese"
                value={venName}
                onChange={(e) => setVenName(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Category</label>
                <select
                  value={venCategory}
                  onChange={(e) => setVenCategory(e.target.value as InventoryDepartment)}
                  className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Credit Days</label>
                <input
                  type="number"
                  value={venCreditDays}
                  onChange={(e) => setVenCreditDays(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Contact Person *</label>
              <input
                type="text"
                required
                value={venContact}
                onChange={(e) => setVenContact(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Phone</label>
                <input
                  type="tel"
                  value={venPhone}
                  onChange={(e) => setVenPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Email</label>
                <input
                  type="email"
                  value={venEmail}
                  onChange={(e) => setVenEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Supplier GSTIN *</label>
              <input
                type="text"
                required
                placeholder="16AABCV1234K1Z5"
                value={venGstin}
                onChange={(e) => setVenGstin(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">City / Location</label>
              <input
                type="text"
                value={venCity}
                onChange={(e) => setVenCity(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
            >
              Register Supplier
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.vendors.map((v) => (
              <div
                key={v.id}
                className="bg-[#141416] border border-white/10 p-5 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#E6CA7E]">
                      {v.category}
                    </span>
                    <h4 className="font-serif text-lg text-[#F8F5F0] mt-0.5">{v.name}</h4>
                  </div>
                  <span className="font-mono text-[11px] px-2 py-0.5 bg-[#0A0A0B] border border-[#C8A24A]/35 text-[#E6CA7E]">
                    {v.creditDays}d Credit
                  </span>
                </div>
                <p className="text-[#F8F5F0]/70">
                  {v.contactPerson} · {v.phone}
                </p>
                <p className="text-[#F8F5F0]/50">{v.city}</p>
                <p className="font-mono text-[11px] text-emerald-300 pt-2 border-t border-white/10">
                  GSTIN: {v.gstin}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
