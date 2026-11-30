import React, { useState } from 'react';
import { Plus, Check } from 'lucide-react';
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

export const SalesView: React.FC = () => {
  const { state, createSalesInvoice, markInvoicePaid, notify } = useErp();
  const [modalOpen, setModalOpen] = useState(false);

  const customers = state.partners.filter((p) => p.type === 'Pelanggan' || p.type === 'Keduanya');
  const [form, setForm] = useState({
    partnerId: customers[0]?.id || '',
    branchId: state.branches[0]?.id || 'BR-02',
    date: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    isPaidImmediately: false,
    lines: [{ itemId: state.items[0]?.id || '', qty: 10, discount: 0 }],
  });

  const totalSales = state.salesInvoices.reduce((s, i) => s + i.total, 0);
  const outstanding = state.salesInvoices.reduce((s, i) => s + (i.total - i.paidAmount), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createSalesInvoice(form);
    if (!res.ok) {
      notify('error', 'Gagal Membuat Faktur', res.error);
      return;
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="05 · sales"
        title="Penjualan & Piutang Usaha"
        description="Faktur penjualan B2B/anggota grosir dengan pemotongan stok gudang, perhitungan PPN, piutang, dan jurnal otomatis."
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Buat Faktur Penjualan
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Penjualan Faktur" value={formatRupiah(totalSales)} tone="positive" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="Piutang Belum Lunas"
            value={formatRupiah(outstanding)}
            tone={outstanding > 0 ? 'warning' : 'positive'}
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Jumlah Faktur" value={`${state.salesInvoices.length} Dokumen`} />
        </div>
      </div>

      <DataTable
        data={state.salesInvoices}
        keyExtractor={(s) => s.id}
        searchPlaceholder="Cari nomor faktur atau pelanggan..."
        searchFields={(s) => `${s.invoiceNo} ${s.partnerName} ${s.paymentStatus}`}
        filterTabs={[
          { id: 'all', label: 'Semua' },
          { id: 'unpaid', label: 'Belum Lunas', predicate: (s) => s.paymentStatus !== 'Lunas' },
          { id: 'paid', label: 'Lunas', predicate: (s) => s.paymentStatus === 'Lunas' },
        ]}
        columns={[
          {
            key: 'no',
            header: 'No. Faktur',
            render: (s) => (
              <div>
                <div className="font-mono-tabular fw-semibold text-xs">{s.invoiceNo}</div>
                <div className="text-xs text-slate-500">Tgl {formatDateID(s.date)}</div>
              </div>
            ),
          },
          { key: 'partner', header: 'Pelanggan', render: (s) => <span className="fw-medium">{s.partnerName}</span> },
          { key: 'sub', header: 'Subtotal', align: 'right', render: (s) => formatRupiah(s.subtotal) },
          { key: 'tax', header: 'PPN', align: 'right', render: (s) => formatRupiah(s.taxAmount) },
          { key: 'total', header: 'Total Tagihan', align: 'right', render: (s) => <span className="fw-bold">{formatRupiah(s.total)}</span> },
          {
            key: 'status',
            header: 'Status',
            render: (s) => (
              <span className={`text-xs fw-semibold ${s.paymentStatus === 'Lunas' ? 'text-emerald-700' : 'text-amber-700'}`}>
                {s.paymentStatus}
              </span>
            ),
          },
          {
            key: 'act',
            header: 'Aksi',
            align: 'right',
            render: (s) =>
              s.paymentStatus !== 'Lunas' ? (
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Check size={14} />}
                  onClick={() => markInvoicePaid(s.id, state.cashAccounts[1]?.id || state.cashAccounts[0].id)}
                >
                  Lunasi
                </Button>
              ) : (
                <span className="text-xs text-slate-400">Terbayar</span>
              ),
          },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Buat Faktur Penjualan Baru" size="lg">
        <form onSubmit={handleSubmit}>
          <div className="row g-2">
            <div className="col-md-6">
              <SelectField
                label="Pelanggan"
                value={form.partnerId}
                onChange={(e) => setForm({ ...form, partnerId: e.target.value })}
                options={customers.map((c) => ({ value: c.id, label: c.name }))}
                required
              />
            </div>
            <div className="col-md-3">
              <DateField label="Tanggal" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div className="col-md-3">
              <DateField label="Jatuh Tempo" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3 mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-xs fw-semibold text-slate-700">Item Penjualan</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setForm({
                    ...form,
                    lines: [...form.lines, { itemId: state.items[0]?.id || '', qty: 1, discount: 0 }],
                  })
                }
              >
                + Tambah Item
              </Button>
            </div>
            {form.lines.map((line, idx) => (
              <div key={idx} className="row g-2 align-items-end mb-2">
                <div className="col-md-6">
                  <SelectField
                    label={idx === 0 ? 'Produk' : ''}
                    className="mb-0"
                    value={line.itemId}
                    onChange={(e) => {
                      const next = [...form.lines];
                      next[idx] = { ...next[idx], itemId: e.target.value };
                      setForm({ ...form, lines: next });
                    }}
                    options={state.items.map((i) => ({
                      value: i.id,
                      label: `${i.name} (Stok: ${i.stock} · ${formatRupiah(i.sellPrice)})`,
                    }))}
                  />
                </div>
                <div className="col-md-3">
                  <NumberField
                    label={idx === 0 ? 'Qty' : ''}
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
                    label={idx === 0 ? 'Diskon' : ''}
                    compact
                    value={line.discount}
                    onChange={(v) => {
                      const next = [...form.lines];
                      next[idx] = { ...next[idx], discount: v };
                      setForm({ ...form, lines: next });
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="form-check mb-3">
            <input
              id="sales-paid-now"
              type="checkbox"
              className="form-check-input"
              checked={form.isPaidImmediately}
              onChange={(e) => setForm({ ...form, isPaidImmediately: e.target.checked })}
            />
            <label htmlFor="sales-paid-now" className="form-check-label text-sm text-slate-700">
              Langsung lunas (masuk ke Bank BRI Koperasi)
            </label>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Terbitkan Faktur & Posting Jurnal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
