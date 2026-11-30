import React, { useState } from 'react';
import { Plus, ArrowDownRight } from 'lucide-react';
import {
  Button,
  CurrencyField,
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
import { SupplyItem } from '../../shared/types/erp';

export const SuppliesView: React.FC = () => {
  const { state, addSupplyItem, recordSupplyUsage, notify } = useErp();
  const [itemModal, setItemModal] = useState(false);
  const [usageModal, setUsageModal] = useState(false);

  const [itemForm, setItemForm] = useState({
    code: `PRL-00${state.supplies.length + 1}`,
    name: '',
    category: 'ATK' as SupplyItem['category'],
    unit: 'Pak',
    stock: 20,
    minStock: 5,
    unitCost: 25000,
  });

  const [usageForm, setUsageForm] = useState({
    supplyId: state.supplies[0]?.id || '',
    branchName: state.branches[0]?.name || 'Kantor Pusat',
    qty: 1,
    requestedBy: state.users[0]?.name || 'Admin',
  });

  const totalSupplyValue = state.supplies.reduce((s, i) => s + i.stock * i.unitCost, 0);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.name.trim()) return;
    addSupplyItem(itemForm);
    setItemModal(false);
    setItemForm({ ...itemForm, name: '' });
  };

  const handleUsage = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordSupplyUsage(usageForm);
    if (!res.ok) {
      notify('error', 'Pemakaian Gagal', res.error);
      return;
    }
    setUsageModal(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="10 · supplies"
        title="Manajemen Perlengkapan"
        description="Stok perlengkapan kantor (ATK), kemasan toko, dan pencatatan pemakaian unit usaha yang otomatis menjurnal beban perlengkapan."
        actions={
          <div className="d-flex gap-2">
            <Button variant="outline" size="sm" icon={<ArrowDownRight size={15} />} onClick={() => setUsageModal(true)}>
              Catat Pemakaian
            </Button>
            <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setItemModal(true)}>
              Tambah Perlengkapan
            </Button>
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Nilai Saldo Perlengkapan" value={formatRupiah(totalSupplyValue)} tone="positive" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Jenis Perlengkapan" value={`${state.supplies.length} Item`} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Riwayat Pemakaian" value={`${state.supplyUsages.length} Transaksi`} />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <DataTable
            data={state.supplies}
            keyExtractor={(s) => s.id}
            searchPlaceholder="Cari perlengkapan..."
            searchFields={(s) => `${s.code} ${s.name} ${s.category}`}
            columns={[
              { key: 'code', header: 'Kode', render: (s) => <span className="font-mono-tabular text-xs fw-semibold">{s.code}</span> },
              {
                key: 'name',
                header: 'Nama Perlengkapan',
                render: (s) => (
                  <div>
                    <div className="fw-medium">{s.name}</div>
                    <div className="text-xs text-slate-500">{s.category}</div>
                  </div>
                ),
              },
              { key: 'stock', header: 'Sisa Stok', align: 'right', render: (s) => `${formatNumberID(s.stock)} ${s.unit}` },
              { key: 'val', header: 'Nilai', align: 'right', render: (s) => formatRupiah(s.stock * s.unitCost) },
            ]}
          />
        </div>

        <div className="col-12 col-lg-5">
          <DataTable
            data={state.supplyUsages}
            keyExtractor={(u) => u.id}
            columns={[
              {
                key: 'item',
                header: 'Pemakaian Unit',
                render: (u) => (
                  <div>
                    <div className="fw-medium text-xs">{u.supplyName}</div>
                    <div className="text-xs text-slate-500">{u.branchName} · {formatDateID(u.date)}</div>
                  </div>
                ),
              },
              { key: 'qty', header: 'Qty', align: 'right', render: (u) => formatNumberID(u.qty) },
              { key: 'cost', header: 'Beban', align: 'right', render: (u) => formatRupiah(u.totalCost) },
            ]}
          />
        </div>
      </div>

      <Modal isOpen={itemModal} onClose={() => setItemModal(false)} title="Tambah Item Perlengkapan">
        <form onSubmit={handleAddItem}>
          <TextField label="Kode Perlengkapan" value={itemForm.code} onChange={(e) => setItemForm({ ...itemForm, code: e.target.value })} required />
          <TextField label="Nama Perlengkapan" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} required />
          <div className="row g-2">
            <div className="col-6">
              <SelectField
                label="Kategori"
                value={itemForm.category}
                onChange={(e) => setItemForm({ ...itemForm, category: e.target.value as any })}
                options={[
                  { value: 'ATK', label: 'ATK' },
                  { value: 'Kemasan', label: 'Kemasan' },
                  { value: 'Kebersihan', label: 'Kebersihan' },
                  { value: 'Operasional Toko', label: 'Operasional Toko' },
                ]}
              />
            </div>
            <div className="col-6">
              <TextField label="Satuan" value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })} required />
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <NumberField label="Stok Awal" value={itemForm.stock} onChange={(v) => setItemForm({ ...itemForm, stock: v })} />
            </div>
            <div className="col-6">
              <CurrencyField label="Harga Satuan" value={itemForm.unitCost} onChange={(v) => setItemForm({ ...itemForm, unitCost: v })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setItemModal(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={usageModal} onClose={() => setUsageModal(false)} title="Catat Pemakaian Perlengkapan">
        <form onSubmit={handleUsage}>
          <SelectField
            label="Perlengkapan"
            value={usageForm.supplyId}
            onChange={(e) => setUsageForm({ ...usageForm, supplyId: e.target.value })}
            options={state.supplies.map((s) => ({ value: s.id, label: `${s.name} (Stok: ${s.stock} ${s.unit})` }))}
          />
          <SelectField
            label="Unit Usaha Pemakai"
            value={usageForm.branchName}
            onChange={(e) => setUsageForm({ ...usageForm, branchName: e.target.value })}
            options={state.branches.map((b) => ({ value: b.name, label: b.name }))}
          />
          <NumberField label="Jumlah Dipakai" value={usageForm.qty} onChange={(v) => setUsageForm({ ...usageForm, qty: v })} required />
          <TextField label="Diminta Oleh" value={usageForm.requestedBy} onChange={(e) => setUsageForm({ ...usageForm, requestedBy: e.target.value })} required />
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setUsageModal(false)}>Batal</Button>
            <Button type="submit" variant="primary">Catat & Posting Beban</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
