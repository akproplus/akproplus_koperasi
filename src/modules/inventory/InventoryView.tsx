import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  Button,
  DataTable,
  Modal,
  NumberField,
  PageHeader,
  SelectField,
  StatCard,
  TextField,
  formatDateID,
  formatNumberID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const InventoryView: React.FC = () => {
  const { state, adjustInventoryStock } = useErp();
  const [tab, setTab] = useState<'stock' | 'movements'>('stock');
  const [opnameOpen, setOpnameOpen] = useState(false);

  const [opnameForm, setOpnameForm] = useState({
    itemId: state.items[0]?.id || '',
    newStock: state.items[0]?.stock || 0,
    note: 'Stock Opname Bulanan',
  });

  const totalInventoryValue = state.items.reduce((s, i) => s + i.stock * i.costPrice, 0);
  const lowStockCount = state.items.filter((i) => i.stock <= i.minStock).length;

  const handleOpname = (e: React.FormEvent) => {
    e.preventDefault();
    adjustInventoryStock(opnameForm);
    setOpnameOpen(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="08 · inventory"
        title="Manajemen Persediaan"
        description="Pemantauan stok real-time lintas gudang, kartu stok mutasi otomatis dari PoS/Penjualan/Pembelian/Manufaktur, serta Stock Opname."
        actions={
          <Button variant="primary" size="sm" icon={<SlidersHorizontal size={15} />} onClick={() => setOpnameOpen(true)}>
            Penyesuaian Stok (Opname)
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Nilai Valuasi Persediaan" value={formatRupiah(totalInventoryValue)} tone="positive" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Total SKU Aktif" value={`${state.items.length} Item`} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="Item Stok Menipis"
            value={`${lowStockCount} Item`}
            tone={lowStockCount > 0 ? 'warning' : 'positive'}
          />
        </div>
      </div>

      <div className="d-inline-flex p-1 bg-slate-100 rounded-lg gap-1 mb-3">
        <button
          type="button"
          onClick={() => setTab('stock')}
          className={`px-3 py-1.5 text-xs fw-semibold rounded-md border-0 ${
            tab === 'stock' ? 'bg-white text-emerald-800 shadow-xs' : 'bg-transparent text-slate-600'
          }`}
        >
          Saldo & Valuasi Stok
        </button>
        <button
          type="button"
          onClick={() => setTab('movements')}
          className={`px-3 py-1.5 text-xs fw-semibold rounded-md border-0 ${
            tab === 'movements' ? 'bg-white text-emerald-800 shadow-xs' : 'bg-transparent text-slate-600'
          }`}
        >
          Kartu Mutasi Stok ({state.stockMovements.length})
        </button>
      </div>

      {tab === 'stock' ? (
        <DataTable
          data={state.items}
          keyExtractor={(i) => i.id}
          searchPlaceholder="Cari SKU atau nama barang..."
          searchFields={(i) => `${i.sku} ${i.name} ${i.category}`}
          columns={[
            { key: 'sku', header: 'SKU', render: (i) => <span className="font-mono-tabular text-xs fw-semibold">{i.sku}</span> },
            {
              key: 'name',
              header: 'Nama Barang',
              render: (i) => (
                <div>
                  <div className="fw-medium">{i.name}</div>
                  <div className="text-xs text-slate-500">{i.category}</div>
                </div>
              ),
            },
            {
              key: 'wh',
              header: 'Gudang',
              render: (i) => state.warehouses.find((w) => w.id === i.warehouseId)?.name || i.warehouseId,
            },
            {
              key: 'stock',
              header: 'Stok Tersedia',
              align: 'right',
              render: (i) => (
                <span className={i.stock <= i.minStock ? 'text-amber-700 fw-bold' : 'fw-semibold'}>
                  {formatNumberID(i.stock)} {i.unit}
                </span>
              ),
            },
            { key: 'cost', header: 'HPP / Unit', align: 'right', render: (i) => formatRupiah(i.costPrice) },
            { key: 'val', header: 'Nilai Persediaan', align: 'right', render: (i) => formatRupiah(i.stock * i.costPrice) },
          ]}
        />
      ) : (
        <DataTable
          data={state.stockMovements}
          keyExtractor={(m) => m.id}
          searchPlaceholder="Cari referensi atau item mutasi..."
          searchFields={(m) => `${m.referenceNo} ${m.itemName} ${m.sourceModule} ${m.note}`}
          columns={[
            { key: 'date', header: 'Tanggal', render: (m) => <span className="text-xs">{formatDateID(m.date)}</span> },
            { key: 'ref', header: 'Referensi', render: (m) => <span className="font-mono-tabular text-xs fw-semibold">{m.referenceNo}</span> },
            { key: 'item', header: 'Item', render: (m) => m.itemName },
            { key: 'src', header: 'Modul Sumber', render: (m) => <span className="text-xs text-emerald-700 fw-medium">{m.sourceModule}</span> },
            {
              key: 'delta',
              header: 'Mutasi',
              align: 'right',
              render: (m) => (
                <span className={m.qtyDelta >= 0 ? 'text-emerald-700 fw-semibold' : 'text-red-700 fw-semibold'}>
                  {m.qtyDelta >= 0 ? `+${formatNumberID(m.qtyDelta)}` : formatNumberID(m.qtyDelta)}
                </span>
              ),
            },
            { key: 'after', header: 'Saldo Akhir', align: 'right', render: (m) => formatNumberID(m.balanceAfter) },
          ]}
        />
      )}

      <Modal isOpen={opnameOpen} onClose={() => setOpnameOpen(false)} title="Penyesuaian Stok (Stock Opname)">
        <form onSubmit={handleOpname}>
          <SelectField
            label="Pilih Item"
            value={opnameForm.itemId}
            onChange={(e) => {
              const found = state.items.find((i) => i.id === e.target.value);
              setOpnameForm({
                ...opnameForm,
                itemId: e.target.value,
                newStock: found?.stock ?? 0,
              });
            }}
            options={state.items.map((i) => ({ value: i.id, label: `${i.sku} - ${i.name} (Saat ini: ${i.stock})` }))}
          />
          <NumberField
            label="Stok Fisik Aktual"
            value={opnameForm.newStock}
            onChange={(v) => setOpnameForm({ ...opnameForm, newStock: v })}
            required
          />
          <TextField
            label="Alasan Penyesuaian"
            value={opnameForm.note}
            onChange={(e) => setOpnameForm({ ...opnameForm, note: e.target.value })}
            required
          />
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setOpnameOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan Penyesuaian</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
