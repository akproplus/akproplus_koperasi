import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Button,
  CurrencyField,
  DataTable,
  DateField,
  Modal,
  NumberField,
  PageHeader,
  SelectField,
  StatCard,
  formatDateID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const PurchasingView: React.FC = () => {
  const { state, createPurchaseOrder, notify } = useErp();
  const [modalOpen, setModalOpen] = useState(false);

  const suppliers = state.partners.filter((p) => p.type === 'Pemasok' || p.type === 'Keduanya');
  const [form, setForm] = useState({
    supplierId: suppliers[0]?.id || '',
    warehouseId: state.warehouses[0]?.id || 'WH-01',
    date: new Date().toISOString().slice(0, 10),
    isPaidImmediately: false,
    lines: [{ itemId: state.items[0]?.id || '', qty: 20, unitCost: state.items[0]?.costPrice || 50000 }],
  });

  const totalPurchase = state.purchaseOrders.reduce((s, p) => s + p.total, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createPurchaseOrder(form);
    if (!res.ok) {
      notify('error', 'Gagal Mencatat Pembelian', res.error);
      return;
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="06 · purchasing"
        title="Pembelian & Pengadaan Barang"
        description="Purchase Order pemasok, penerimaan barang ke gudang persediaan, pencatatan PPN Masukan, dan utang usaha."
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Buat PO & Terima Barang
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Pengadaan Tercatat" value={formatRupiah(totalPurchase)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Jumlah Pemasok Aktif" value={`${suppliers.length} Pemasok`} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Dokumen PO" value={`${state.purchaseOrders.length} PO`} />
        </div>
      </div>

      <DataTable
        data={state.purchaseOrders}
        keyExtractor={(p) => p.id}
        searchPlaceholder="Cari nomor PO atau pemasok..."
        searchFields={(p) => `${p.poNo} ${p.supplierName} ${p.status}`}
        columns={[
          {
            key: 'poNo',
            header: 'No. PO',
            render: (p) => (
              <div>
                <div className="font-mono-tabular fw-semibold text-xs">{p.poNo}</div>
                <div className="text-xs text-slate-500">{formatDateID(p.date)}</div>
              </div>
            ),
          },
          { key: 'sup', header: 'Pemasok', render: (p) => <span className="fw-medium">{p.supplierName}</span> },
          {
            key: 'wh',
            header: 'Gudang Tujuan',
            render: (p) => state.warehouses.find((w) => w.id === p.warehouseId)?.name || p.warehouseId,
          },
          { key: 'sub', header: 'DPP', align: 'right', render: (p) => formatRupiah(p.subtotal) },
          { key: 'tax', header: 'PPN Masukan', align: 'right', render: (p) => formatRupiah(p.taxAmount) },
          { key: 'tot', header: 'Total PO', align: 'right', render: (p) => <span className="fw-bold">{formatRupiah(p.total)}</span> },
          { key: 'st', header: 'Status', render: (p) => <span className="text-xs fw-semibold text-emerald-700">{p.status}</span> },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Buat Purchase Order & Penerimaan" size="lg">
        <form onSubmit={handleSubmit}>
          <div className="row g-2">
            <div className="col-md-5">
              <SelectField
                label="Pemasok"
                value={form.supplierId}
                onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
                required
              />
            </div>
            <div className="col-md-4">
              <SelectField
                label="Gudang Penerima"
                value={form.warehouseId}
                onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
                options={state.warehouses.map((w) => ({ value: w.id, label: w.name }))}
                required
              />
            </div>
            <div className="col-md-3">
              <DateField label="Tanggal" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3 mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-xs fw-semibold text-slate-700">Daftar Barang Dibeli</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setForm({
                    ...form,
                    lines: [
                      ...form.lines,
                      { itemId: state.items[0]?.id || '', qty: 10, unitCost: state.items[0]?.costPrice || 10000 },
                    ],
                  })
                }
              >
                + Baris Barang
              </Button>
            </div>
            {form.lines.map((line, idx) => (
              <div key={idx} className="row g-2 align-items-end mb-2">
                <div className="col-md-6">
                  <SelectField
                    label={idx === 0 ? 'Produk / Bahan Baku' : ''}
                    className="mb-0"
                    value={line.itemId}
                    onChange={(e) => {
                      const item = state.items.find((i) => i.id === e.target.value);
                      const next = [...form.lines];
                      next[idx] = {
                        ...next[idx],
                        itemId: e.target.value,
                        unitCost: item?.costPrice ?? next[idx].unitCost,
                      };
                      setForm({ ...form, lines: next });
                    }}
                    options={state.items.map((i) => ({ value: i.id, label: `${i.sku} - ${i.name}` }))}
                  />
                </div>
                <div className="col-md-3">
                  <NumberField
                    label={idx === 0 ? 'Qty Masuk' : ''}
                    compact
                    value={line.qty}
                    onChange={(v) => {
                      const next = [...form.lines];
                      next[idx] = { ...next[idx], qty: v };
                      setForm({ ...form, lines: next });
                    }}
                  />
                </div>
                <div className="col-md-3">
                  <CurrencyField
                    label={idx === 0 ? 'Harga Beli Satuan' : ''}
                    compact
                    value={line.unitCost}
                    onChange={(v) => {
                      const next = [...form.lines];
                      next[idx] = { ...next[idx], unitCost: v };
                      setForm({ ...form, lines: next });
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="form-check mb-3">
            <input
              id="po-paid-now"
              type="checkbox"
              className="form-check-input"
              checked={form.isPaidImmediately}
              onChange={(e) => setForm({ ...form, isPaidImmediately: e.target.checked })}
            />
            <label htmlFor="po-paid-now" className="form-check-label text-sm text-slate-700">
              Bayar tunai / transfer langsung (potong Bank BRI Koperasi)
            </label>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Terima Barang & Posting Jurnal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
