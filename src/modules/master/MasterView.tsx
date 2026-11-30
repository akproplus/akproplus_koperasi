import React, { useState } from 'react';
import { Plus } from 'lucide-react';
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
  formatNumberID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';
import { MasterItem, MasterPartner } from '../../shared/types/erp';

export const MasterView: React.FC = () => {
  const { state, addMember, addPartner, addItem, addBranch } = useErp();
  const [tab, setTab] = useState<'members' | 'partners' | 'items' | 'branches'>('items');
  const [modalOpen, setModalOpen] = useState(false);

  const [memberForm, setMemberForm] = useState({
    memberNo: `AGT-2026-00${state.members.length + 5}`,
    name: '',
    nik: '',
    phone: '',
    simpananPokok: 1000000,
    simpananWajib: 500000,
  });

  const [partnerForm, setPartnerForm] = useState({
    code: `PRT-00${state.partners.length + 5}`,
    name: '',
    type: 'Pelanggan' as MasterPartner['type'],
    npwp: '',
    phone: '',
    city: 'Bandung',
    paymentTermDays: 14,
  });

  const [itemForm, setItemForm] = useState({
    sku: `BRG-00${state.items.length + 7}`,
    barcode: '',
    name: '',
    category: 'Sembako' as MasterItem['category'],
    unit: 'Pcs',
    costPrice: 10000,
    sellPrice: 12500,
    stock: 0,
    minStock: 10,
    warehouseId: state.warehouses[0]?.id || 'WH-01',
    taxable: true,
  });

  const [branchForm, setBranchForm] = useState({
    code: '',
    name: '',
    type: 'Waserda / Ritel' as const,
    city: 'Bandung',
  });

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'members') {
      if (!memberForm.name.trim()) return;
      addMember({
        ...memberForm,
        joinDate: new Date().toISOString().slice(0, 10),
        shuPoints: 0,
        status: 'Aktif',
      });
    } else if (tab === 'partners') {
      if (!partnerForm.name.trim()) return;
      addPartner(partnerForm);
    } else if (tab === 'items') {
      if (!itemForm.name.trim()) return;
      addItem(itemForm);
    } else {
      if (!branchForm.name.trim()) return;
      addBranch({ ...branchForm, active: true });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="02 · master"
        title="Data Master Lintas Modul"
        description="Sumber data terpusat untuk Anggota Koperasi, Pelanggan, Pemasok, Katalog Produk & Jasa, Gudang, dan Unit Usaha."
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Tambah {tab === 'members' ? 'Anggota' : tab === 'partners' ? 'Mitra' : tab === 'items' ? 'Produk' : 'Unit Usaha'}
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <StatCard label="Anggota Terdaftar" value={formatNumberID(state.members.length)} detail="Aktif berhak atas SHU" />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard label="Pelanggan & Pemasok" value={formatNumberID(state.partners.length)} detail="Mitra B2B & supplier" />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard label="Katalog Produk/Jasa" value={formatNumberID(state.items.length)} detail="Terhubung ke PoS & Gudang" />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard label="Unit Usaha & Gudang" value={`${state.branches.length} Unit · ${state.warehouses.length} Gudang`} />
        </div>
      </div>

      <div className="d-inline-flex p-1 bg-slate-100 rounded-lg gap-1 mb-3">
        {[
          { id: 'items', label: `Produk & Jasa (${state.items.length})` },
          { id: 'members', label: `Anggota Koperasi (${state.members.length})` },
          { id: 'partners', label: `Pelanggan & Pemasok (${state.partners.length})` },
          { id: 'branches', label: `Unit Usaha (${state.branches.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`px-3 py-1.5 text-xs fw-semibold rounded-md border-0 whitespace-nowrap ${
              tab === t.id ? 'bg-white text-emerald-800 shadow-xs' : 'bg-transparent text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'items' && (
        <DataTable
          data={state.items}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Cari SKU, barcode, atau nama produk..."
          searchFields={(r) => `${r.sku} ${r.barcode} ${r.name} ${r.category}`}
          columns={[
            {
              key: 'sku',
              header: 'SKU / Barcode',
              render: (r) => (
                <div>
                  <div className="fw-semibold font-mono-tabular text-xs">{r.sku}</div>
                  <div className="text-xs text-slate-400 font-mono-tabular">{r.barcode || '-'}</div>
                </div>
              ),
            },
            {
              key: 'name',
              header: 'Nama Produk / Jasa',
              render: (r) => (
                <div>
                  <div className="fw-medium text-slate-900">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.category} · Satuan {r.unit}</div>
                </div>
              ),
            },
            { key: 'cost', header: 'Harga Pokok', align: 'right', render: (r) => formatRupiah(r.costPrice) },
            { key: 'sell', header: 'Harga Jual', align: 'right', render: (r) => formatRupiah(r.sellPrice) },
            {
              key: 'stock',
              header: 'Stok',
              align: 'right',
              render: (r) => (
                <span className={r.stock <= r.minStock ? 'text-amber-700 fw-semibold' : ''}>
                  {formatNumberID(r.stock)} {r.unit}
                </span>
              ),
            },
            {
              key: 'tax',
              header: 'PPN',
              align: 'center',
              render: (r) => <span className="text-xs text-slate-600">{r.taxable ? '11%' : 'Bebas'}</span>,
            },
          ]}
        />
      )}

      {tab === 'members' && (
        <DataTable
          data={state.members}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Cari nomor anggota atau nama..."
          searchFields={(r) => `${r.memberNo} ${r.name} ${r.nik}`}
          columns={[
            { key: 'no', header: 'No. Anggota', render: (r) => <span className="font-mono-tabular text-xs fw-semibold">{r.memberNo}</span> },
            {
              key: 'name',
              header: 'Nama Anggota',
              render: (r) => (
                <div>
                  <div className="fw-medium text-slate-900">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.phone}</div>
                </div>
              ),
            },
            { key: 'pokok', header: 'Simpanan Pokok', align: 'right', render: (r) => formatRupiah(r.simpananPokok) },
            { key: 'wajib', header: 'Simpanan Wajib', align: 'right', render: (r) => formatRupiah(r.simpananWajib) },
            { key: 'shu', header: 'Poin SHU', align: 'right', render: (r) => formatNumberID(r.shuPoints) },
            { key: 'status', header: 'Status', render: (r) => <span className="text-xs fw-medium text-emerald-700">{r.status}</span> },
          ]}
        />
      )}

      {tab === 'partners' && (
        <DataTable
          data={state.partners}
          keyExtractor={(r) => r.id}
          searchPlaceholder="Cari kode atau nama pelanggan/pemasok..."
          searchFields={(r) => `${r.code} ${r.name} ${r.type} ${r.city}`}
          columns={[
            { key: 'code', header: 'Kode', render: (r) => <span className="font-mono-tabular text-xs fw-semibold">{r.code}</span> },
            { key: 'name', header: 'Nama Mitra', render: (r) => <span className="fw-medium text-slate-900">{r.name}</span> },
            { key: 'type', header: 'Kategori', render: (r) => <span className="text-xs text-slate-600">{r.type}</span> },
            { key: 'city', header: 'Kota', render: (r) => r.city },
            { key: 'term', header: 'TOP (Hari)', align: 'right', render: (r) => `${r.paymentTermDays} hari` },
          ]}
        />
      )}

      {tab === 'branches' && (
        <DataTable
          data={state.branches}
          keyExtractor={(r) => r.id}
          columns={[
            { key: 'code', header: 'Kode', render: (r) => <span className="font-mono-tabular text-xs fw-semibold">{r.code}</span> },
            { key: 'name', header: 'Nama Unit Usaha', render: (r) => <span className="fw-medium text-slate-900">{r.name}</span> },
            { key: 'type', header: 'Tipe Unit', render: (r) => r.type },
            { key: 'city', header: 'Kota', render: (r) => r.city },
            { key: 'status', header: 'Status', render: (r) => <span className="text-xs text-emerald-700 fw-medium">{r.active ? 'Aktif' : 'Nonaktif'}</span> },
          ]}
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          tab === 'members'
            ? 'Registrasi Anggota Koperasi'
            : tab === 'partners'
            ? 'Tambah Pelanggan / Pemasok'
            : tab === 'items'
            ? 'Tambah Master Produk & Jasa'
            : 'Tambah Unit Usaha'
        }
      >
        <form onSubmit={handleSubmitModal}>
          {tab === 'items' && (
            <>
              <div className="row g-2">
                <div className="col-6">
                  <TextField label="SKU" value={itemForm.sku} onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value })} required />
                </div>
                <div className="col-6">
                  <TextField label="Barcode" value={itemForm.barcode} onChange={(e) => setItemForm({ ...itemForm, barcode: e.target.value })} />
                </div>
              </div>
              <TextField label="Nama Item" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} required />
              <div className="row g-2">
                <div className="col-6">
                  <SelectField
                    label="Kategori"
                    value={itemForm.category}
                    onChange={(e) => setItemForm({ ...itemForm, category: e.target.value as MasterItem['category'] })}
                    options={[
                      { value: 'Sembako', label: 'Sembako' },
                      { value: 'Produk Olahan', label: 'Produk Olahan' },
                      { value: 'Bahan Baku', label: 'Bahan Baku' },
                      { value: 'Perlengkapan', label: 'Perlengkapan' },
                      { value: 'Jasa', label: 'Jasa' },
                    ]}
                  />
                </div>
                <div className="col-6">
                  <TextField label="Satuan" value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })} required />
                </div>
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <CurrencyField label="Harga Pokok (HPP)" value={itemForm.costPrice} onChange={(v) => setItemForm({ ...itemForm, costPrice: v })} required />
                </div>
                <div className="col-6">
                  <CurrencyField label="Harga Jual" value={itemForm.sellPrice} onChange={(v) => setItemForm({ ...itemForm, sellPrice: v })} required />
                </div>
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <NumberField label="Stok Awal" value={itemForm.stock} onChange={(v) => setItemForm({ ...itemForm, stock: v })} />
                </div>
                <div className="col-6">
                  <NumberField label="Batas Minimum" value={itemForm.minStock} onChange={(v) => setItemForm({ ...itemForm, minStock: v })} />
                </div>
              </div>
            </>
          )}

          {tab === 'members' && (
            <>
              <TextField label="Nomor Anggota" value={memberForm.memberNo} onChange={(e) => setMemberForm({ ...memberForm, memberNo: e.target.value })} required />
              <TextField label="Nama Lengkap" value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} required />
              <div className="row g-2">
                <div className="col-6">
                  <TextField label="NIK" value={memberForm.nik} onChange={(e) => setMemberForm({ ...memberForm, nik: e.target.value })} />
                </div>
                <div className="col-6">
                  <TextField label="No. Telepon" value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} />
                </div>
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <CurrencyField label="Simpanan Pokok" value={memberForm.simpananPokok} onChange={(v) => setMemberForm({ ...memberForm, simpananPokok: v })} />
                </div>
                <div className="col-6">
                  <CurrencyField label="Simpanan Wajib Awal" value={memberForm.simpananWajib} onChange={(v) => setMemberForm({ ...memberForm, simpananWajib: v })} />
                </div>
              </div>
            </>
          )}

          {tab === 'partners' && (
            <>
              <div className="row g-2">
                <div className="col-6">
                  <TextField label="Kode Mitra" value={partnerForm.code} onChange={(e) => setPartnerForm({ ...partnerForm, code: e.target.value })} required />
                </div>
                <div className="col-6">
                  <SelectField
                    label="Jenis Mitra"
                    value={partnerForm.type}
                    onChange={(e) => setPartnerForm({ ...partnerForm, type: e.target.value as MasterPartner['type'] })}
                    options={[
                      { value: 'Pelanggan', label: 'Pelanggan' },
                      { value: 'Pemasok', label: 'Pemasok' },
                      { value: 'Keduanya', label: 'Pelanggan & Pemasok' },
                    ]}
                  />
                </div>
              </div>
              <TextField label="Nama Perusahaan / Paguyuban" value={partnerForm.name} onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })} required />
              <div className="row g-2">
                <div className="col-6">
                  <TextField label="Kota" value={partnerForm.city} onChange={(e) => setPartnerForm({ ...partnerForm, city: e.target.value })} />
                </div>
                <div className="col-6">
                  <NumberField label="Termin Pembayaran (Hari)" value={partnerForm.paymentTermDays} onChange={(v) => setPartnerForm({ ...partnerForm, paymentTermDays: v })} />
                </div>
              </div>
            </>
          )}

          {tab === 'branches' && (
            <>
              <TextField label="Kode Unit" value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} required />
              <TextField label="Nama Unit Usaha" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} required />
              <TextField label="Kota" value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} />
            </>
          )}

          <div className="d-flex justify-content-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan Data</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
