import React, { useState } from 'react';
import { Factory, Play } from 'lucide-react';
import {
  Button,
  DataTable,
  Modal,
  NumberField,
  PageHeader,
  SelectField,
  StatCard,
  formatDateID,
  formatNumberID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const ManufacturingView: React.FC = () => {
  const { state, executeWorkOrder, notify } = useErp();
  const [woModal, setWoModal] = useState(false);

  const [woForm, setWoForm] = useState({
    bomId: state.boms[0]?.id || '',
    batchQty: 5,
  });

  const handleRunWo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = executeWorkOrder(woForm.bomId, woForm.batchQty);
    if (!res.ok) {
      notify('error', 'Produksi Gagal', res.error);
      return;
    }
    setWoModal(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="13 · manufacturing"
        title="Manajemen Manufaktur & Unit Produksi"
        description="Resep produksi (Bill of Materials / BOM) dan Perintah Kerja (Work Order) yang mengonversi bahan baku menjadi produk jadi di Persediaan."
        actions={
          <Button variant="primary" size="sm" icon={<Play size={15} />} onClick={() => setWoModal(true)}>
            Jalankan Perintah Kerja (WO)
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Resep Produksi (BOM)" value={`${state.boms.length} Resep`} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Work Order Selesai" value={`${state.workOrders.length} Batch`} tone="positive" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="Total Nilai Produksi"
            value={formatRupiah(state.workOrders.reduce((s, w) => s + w.totalProductionCost, 0))}
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 h-100">
            <div className="d-flex align-items-center gap-2 mb-3">
              <Factory size={18} className="text-emerald-700" />
              <h2 className="fs-6 fw-semibold mb-0">Bill of Materials (BOM) Aktif</h2>
            </div>
            {state.boms.map((bom) => (
              <div key={bom.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 mb-2">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div>
                    <div className="font-mono-tabular text-xs fw-bold text-emerald-800">{bom.bomCode}</div>
                    <div className="fw-semibold text-sm">{bom.finishedItemName}</div>
                  </div>
                  <span className="text-xs text-slate-600 tabular-nums">Output: {bom.outputQty} unit / batch</span>
                </div>
                <div className="text-xs text-slate-600 mb-1 fw-medium">Komposisi Bahan Baku:</div>
                <ul className="mb-2 ps-3 text-xs text-slate-700">
                  {bom.ingredients.map((ing) => (
                    <li key={ing.itemId}>
                      {ing.itemName} — {formatNumberID(ing.qty, 1)} ({formatRupiah(ing.qty * ing.unitCost)})
                    </li>
                  ))}
                </ul>
                <div className="text-xs text-slate-500 font-mono-tabular">
                  Overhead Produksi / Batch: {formatRupiah(bom.overheadCost)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <DataTable
            data={state.workOrders}
            keyExtractor={(w) => w.id}
            columns={[
              {
                key: 'wo',
                header: 'No. Work Order',
                render: (w) => (
                  <div>
                    <div className="font-mono-tabular text-xs fw-semibold">{w.woNo}</div>
                    <div className="text-xs text-slate-500">{formatDateID(w.date)}</div>
                  </div>
                ),
              },
              { key: 'item', header: 'Produk Jadi', render: (w) => w.finishedItemName },
              { key: 'batch', header: 'Batch', align: 'right', render: (w) => formatNumberID(w.batchQty) },
              { key: 'cost', header: 'Biaya Produksi', align: 'right', render: (w) => formatRupiah(w.totalProductionCost) },
              { key: 'st', header: 'Status', render: (w) => <span className="text-xs fw-semibold text-emerald-700">{w.status}</span> },
            ]}
          />
        </div>
      </div>

      <Modal isOpen={woModal} onClose={() => setWoModal(false)} title="Jalankan Perintah Kerja Produksi">
        <form onSubmit={handleRunWo}>
          <SelectField
            label="Pilih Resep BOM"
            value={woForm.bomId}
            onChange={(e) => setWoForm({ ...woForm, bomId: e.target.value })}
            options={state.boms.map((b) => ({
              value: b.id,
              label: `${b.bomCode} - ${b.finishedItemName} (Output ${b.outputQty}/batch)`,
            }))}
          />
          <NumberField
            label="Jumlah Batch Produksi"
            value={woForm.batchQty}
            onChange={(v) => setWoForm({ ...woForm, batchQty: Math.max(1, v) })}
            required
          />
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 mb-3">
            Eksekusi Work Order akan otomatis memotong stok bahan baku di gudang produksi, menambah stok produk jadi, dan memposting jurnal konversi biaya produksi.
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setWoModal(false)}>Batal</Button>
            <Button type="submit" variant="primary">Produksi Sekarang</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
