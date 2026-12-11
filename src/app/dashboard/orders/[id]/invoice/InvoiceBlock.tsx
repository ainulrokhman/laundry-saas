/** Blok tampilan invoice A4 (presentasi murni). */

import { cn, formatCurrency, formatDateTime } from '@/lib/utils';
import styles from './print.module.css';
import { paymentBadge, paymentLabel } from './invoice-helpers';
import type { InvoiceData } from './invoice-types';

export function InvoiceBlock(props: { data: InvoiceData }) {
  const { data } = props;
  return (
    <div className={cn('bg-white', styles.invoicePaper)}>
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
        <div>
          <h3 className="mb-1">{data.outlet.name}</h3>
          <div className="text-muted">{data.outlet.address}</div>
          {data.outlet.contactPhone ? <div className="text-muted">WA: {data.outlet.contactPhone}</div> : null}
        </div>
        <div className="text-end">
          <div className="fw-semibold">INVOICE</div>
          <div className="text-muted small">Kode: {data.trackingCode}</div>
          <div className="text-muted small">Tanggal: {formatDateTime(data.createdAt)}</div>
        </div>
      </div>

      <hr />

      <div className="row g-2">
        <div className="col-md-6">
          <div className="small text-muted">Pelanggan</div>
          <div className="fw-semibold">{data.customerName || '-'}</div>
          <div className="text-muted small">{data.customerPhone || ''}</div>
        </div>
        <div className="col-md-6 text-md-end">
          <div className="small text-muted">Status Pembayaran</div>
          <div>
            <span className={cn('badge', paymentBadge(data.paymentStatus))}>{paymentLabel(data.paymentStatus)}</span>
          </div>
          {data.paidAt ? <div className="text-muted small mt-1">Lunas: {formatDateTime(data.paidAt)}</div> : null}
          {data.dpPaidAt ? <div className="text-muted small">DP: {formatDateTime(data.dpPaidAt)}</div> : null}
        </div>
      </div>

      {data.notes ? (
        <div className="alert alert-secondary py-2 mt-3 mb-0" role="alert">
          <div className="small text-muted mb-1">Catatan</div>
          <div>{data.notes}</div>
        </div>
      ) : null}

      <div className="table-responsive mt-3">
        <table className="table table-sm">
          <thead className="table-light">
            <tr>
              <th>Layanan</th>
              <th className="text-end">Qty</th>
              <th className="text-end">Harga</th>
              <th className="text-end">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it) => (
              <tr key={it.id}>
                <td>
                  <div className="fw-semibold">{it.serviceName}</div>
                  <div className="text-muted small">{it.serviceUnit ? `Unit: ${it.serviceUnit}` : ''}</div>
                </td>
                <td className="text-end">{Number(it.quantity)}</td>
                <td className="text-end">{formatCurrency(it.unitPrice)}</td>
                <td className="text-end">{formatCurrency(it.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="row justify-content-end">
        <div className="col-md-6">
          <div className="border rounded p-2 bg-body-tertiary">
            <div className="d-flex justify-content-between">
              <div>Total</div>
              <div className="fw-bold">{formatCurrency(data.totalAmount)}</div>
            </div>
            <div className="d-flex justify-content-between">
              <div>DP</div>
              <div>{formatCurrency(data.dpAmount || 0)}</div>
            </div>
            <div className="d-flex justify-content-between">
              <div>Sisa</div>
              <div className="fw-semibold">{formatCurrency(data.remainingAmount || 0)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

