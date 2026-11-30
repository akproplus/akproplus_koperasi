import React, { useMemo, useState } from 'react';
import { ShoppingBag, Trash2, Printer } from 'lucide-react';
import {
  Button,
  CurrencyField,
  Modal,
  NumberField,
  PageHeader,
  SelectField,
  formatDateTimeID,
  formatNumberID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';
import { PosTransaction } from '../../shared/types/erp';

export const PosView: React.FC = () => {
  const { state, checkoutPos, notify } = useErp();
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<{ itemId: string; qty: number; discount: number }[]>([]);
  const [memberId, setMemberId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PosTransaction['paymentMethod']>('Tunai');
  const [amountTendered, setAmountTendered] = useState(0);
  const [receiptModal, setReceiptModal] = useState<PosTransaction | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const retailItems = useMemo(
    () =>
      state.items.filter(
        (i) =>
          i.category !== 'Bahan Baku' &&
          (i.name.toLowerCase().includes(search.toLowerCase()) ||
            i.sku.toLowerCase().includes(search.toLowerCase()) ||
            i.barcode.includes(search))
      ),
    [state.items, search]
  );

  const addToCart = (itemId: string) => {
    const item = state.items.find((i) => i.id === itemId);
    if (!item || item.stock <= 0) {
      notify('error', 'Stok Habis', 'Item ini tidak memiliki stok tersedia.');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === itemId);
      if (existing) {
        if (existing.qty >= item.stock) return prev;
        return prev.map((c) => (c.itemId === itemId ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { itemId, qty: 1, discount: 0 }];
    });
  };

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const c of cart) {
      const item = state.items.find((i) => i.id === c.itemId);
      if (!item) continue;
      const lineNet = Math.max(0, c.qty * item.sellPrice - c.discount);
      subtotal += lineNet;
      if (item.taxable) {
        tax += Math.round(lineNet * 0.11);
      }
    }
    return { subtotal, tax, total: subtotal + tax };
  }, [cart, state.items]);

  const changeAmount =
    paymentMethod === 'Tunai' ? Math.max(0, amountTendered - totals.total) : 0;

  const handleCheckout = () => {
    const res = checkoutPos({
      memberId: memberId || undefined,
      paymentMethod,
      amountTendered,
      items: cart,
    });
    if (!res.ok) {
      notify('error', 'Pembayaran Gagal', res.error);
      return;
    }
    setCart([]);
    setAmountTendered(0);
    if (res.receipt) {
      setReceiptModal(res.receipt);
    }
  };

  return (
    <div>
      <PageHeader
        moduleCode="07 · pos"
        title="PoS / Kasir Waserda Koperasi"
        description="Terminal kasir terpadu dengan poin SHU anggota, format input Rupiah Indonesia, pemotongan stok, dan auto-jurnal."
        actions={
          <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
            Riwayat Struk ({state.posTransactions.length})
          </Button>
        }
      />

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <div className="bg-white border border-slate-200 rounded-xl p-3">
            <div className="mb-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama produk, SKU, atau scan barcode..."
                aria-label="Cari produk kasir"
                className="form-control form-control-sm py-2 rounded-lg border-slate-300"
              />
            </div>

            <div className="row g-2">
              {retailItems.map((item) => (
                <div key={item.id} className="col-12 col-sm-6">
                  <button
                    type="button"
                    disabled={item.stock <= 0}
                    onClick={() => addToCart(item.id)}
                    className="w-100 text-start p-3 rounded-lg border border-slate-200 bg-white hover:border-emerald-600 hover:bg-emerald-50/40 transition-colors d-flex flex-column justify-content-between h-100"
                  >
                    <div>
                      <div className="text-xs text-slate-400 font-mono-tabular">{item.sku} · {item.category}</div>
                      <div className="text-sm fw-semibold text-slate-900 mt-0.5">{item.name}</div>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top border-slate-100">
                      <span className="text-sm fw-bold text-emerald-700 font-mono-tabular">
                        {formatRupiah(item.sellPrice)}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        Stok: {formatNumberID(item.stock)}
                      </span>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom border-slate-200">
              <div className="d-flex align-items-center gap-2">
                <ShoppingBag size={18} className="text-emerald-700" />
                <h2 className="fs-6 fw-semibold mb-0">Keranjang Kasir</h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="btn btn-sm btn-link text-danger text-xs p-0 text-decoration-none"
                >
                  Kosongkan
                </button>
              )}
            </div>

            <SelectField
              label="Anggota Koperasi (Opsional · Poin SHU)"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              placeholder="Pelanggan Umum (Non-Anggota)"
              options={state.members.map((m) => ({
                value: m.id,
                label: `${m.memberNo} - ${m.name}`,
              }))}
            />

            {cart.length === 0 ? (
              <div className="text-center py-4 text-sm text-slate-400 border border-dashed border-slate-200 rounded-lg mb-3">
                Pilih produk di sebelah kiri untuk mulai transaksi.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2 mb-3">
                {cart.map((c) => {
                  const item = state.items.find((i) => i.id === c.itemId);
                  if (!item) return null;
                  return (
                    <div key={c.itemId} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <div className="text-sm fw-semibold text-slate-900">{item.name}</div>
                          <div className="text-xs text-slate-500 font-mono-tabular">
                            {formatRupiah(item.sellPrice)} / {item.unit}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Hapus ${item.name}`}
                          onClick={() => setCart(cart.filter((x) => x.itemId !== c.itemId))}
                          className="btn btn-sm btn-link text-danger p-0"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="row g-2 align-items-center">
                        <div className="col-5">
                          <NumberField
                            label=""
                            ariaLabel={`Jumlah ${item.name}`}
                            compact
                            value={c.qty}
                            onChange={(v) =>
                              setCart(
                                cart.map((x) =>
                                  x.itemId === c.itemId ? { ...x, qty: Math.max(1, Math.min(item.stock, v)) } : x
                                )
                              )
                            }
                          />
                        </div>
                        <div className="col-7 text-end font-mono-tabular fw-semibold text-sm">
                          {formatRupiah(c.qty * item.sellPrice - c.discount)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="border-top border-slate-200 pt-3 mb-3 d-flex flex-column gap-1.5 text-sm">
              <div className="d-flex justify-content-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono-tabular">{formatRupiah(totals.subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between text-slate-600">
                <span>PPN (11% item kena pajak)</span>
                <span className="font-mono-tabular">{formatRupiah(totals.tax)}</span>
              </div>
              <div className="d-flex justify-content-between fs-5 fw-bold text-slate-900 pt-1 border-top border-slate-200">
                <span>Total Tagihan</span>
                <span className="font-mono-tabular text-emerald-700">{formatRupiah(totals.total)}</span>
              </div>
            </div>

            <SelectField
              label="Metode Pembayaran"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              options={[
                { value: 'Tunai', label: 'Tunai (Kasir)' },
                { value: 'QRIS', label: 'QRIS Koperasi' },
                { value: 'Transfer Bank', label: 'Transfer Bank BRI' },
                { value: 'Potong Simpanan', label: 'Potong Simpanan Anggota' },
              ]}
            />

            {paymentMethod === 'Tunai' && (
              <>
                <CurrencyField
                  label="Uang Diterima"
                  value={amountTendered}
                  onChange={setAmountTendered}
                />
                <div className="d-flex justify-content-between text-sm fw-semibold mb-3 px-2 py-2 rounded-lg bg-emerald-50 text-emerald-900">
                  <span>Kembalian</span>
                  <span className="font-mono-tabular">{formatRupiah(changeAmount)}</span>
                </div>
              </>
            )}

            <Button
              variant="primary"
              fullWidth
              disabled={cart.length === 0}
              onClick={handleCheckout}
            >
              Proses Pembayaran & Cetak Struk
            </Button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(receiptModal)}
        onClose={() => setReceiptModal(null)}
        title="Struk Transaksi PoS AKPRO+"
        size="sm"
      >
        {receiptModal && (
          <div className="text-sm">
            <div className="text-center pb-3 mb-3 border-bottom border-dashed border-slate-300">
              <div className="fw-bold text-slate-900">{state.tenant.name}</div>
              <div className="text-xs text-slate-500">{receiptModal.receiptNo}</div>
              <div className="text-xs text-slate-500">{formatDateTimeID(receiptModal.date)}</div>
              <div className="text-xs text-slate-600 mt-1">Pelanggan: {receiptModal.memberName}</div>
            </div>
            <div className="d-flex flex-column gap-1.5 pb-3 mb-3 border-bottom border-dashed border-slate-300">
              {receiptModal.items.map((it) => (
                <div key={it.itemId} className="d-flex justify-content-between text-xs">
                  <span>
                    {it.itemName} × {it.qty}
                  </span>
                  <span className="font-mono-tabular">{formatRupiah(it.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="d-flex flex-column gap-1 text-xs mb-3">
              <div className="d-flex justify-content-between">
                <span>Subtotal</span>
                <span className="font-mono-tabular">{formatRupiah(receiptModal.subtotal)}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span>PPN</span>
                <span className="font-mono-tabular">{formatRupiah(receiptModal.taxAmount)}</span>
              </div>
              <div className="d-flex justify-content-between fw-bold text-sm text-emerald-800 pt-1">
                <span>Total ({receiptModal.paymentMethod})</span>
                <span className="font-mono-tabular">{formatRupiah(receiptModal.total)}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span>Dibayar</span>
                <span className="font-mono-tabular">{formatRupiah(receiptModal.amountTendered)}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span>Kembalian</span>
                <span className="font-mono-tabular">{formatRupiah(receiptModal.changeAmount)}</span>
              </div>
            </div>
            <Button
              variant="outline"
              fullWidth
              icon={<Printer size={15} />}
              onClick={() => setReceiptModal(null)}
            >
              Selesai
            </Button>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Riwayat Transaksi Kasir"
        size="lg"
      >
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>No. Struk</th>
                <th>Waktu</th>
                <th>Pelanggan</th>
                <th>Metode</th>
                <th className="text-end">Total</th>
              </tr>
            </thead>
            <tbody>
              {state.posTransactions.map((p) => (
                <tr key={p.id}>
                  <td className="font-mono-tabular text-xs fw-semibold">{p.receiptNo}</td>
                  <td className="text-xs">{formatDateTimeID(p.date)}</td>
                  <td className="text-xs">{p.memberName}</td>
                  <td className="text-xs">{p.paymentMethod}</td>
                  <td className="text-end font-mono-tabular fw-semibold">{formatRupiah(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};
