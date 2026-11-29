import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/common/Icon';
import {
  getPaymentRecords,
  confirmCounterPayment,
} from '../../services/adminOrderService';

const money = value => value == null ? '—' : `$${Number(value).toFixed(2)}`;
const methods = { CARD: 'Card (demo)', COUNTER: 'Pay at counter' };
const statuses = { PAID: 'Paid', UNPAID: 'Unpaid', REFUNDED: 'Refunded' };
const methodLabel = order => methods[order.payment_method] || 'Not recorded';
const statusLabel = order => statuses[order.payment_status] || 'Unknown';
const eligible = order => order.status !== 'CANCELLED' &&
  order.payment_method === 'COUNTER' && order.payment_status === 'UNPAID';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    timeZone: 'Asia/Phnom_Penh',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function PaymentStat({ label, value, hint, icon, tone }) {
  return (
    <article className={`a-payment-stat a-payment-stat-${tone}`}>
      <div className="a-payment-stat-top">
        <span>{label}</span>
        <Icon name={icon} size={22} />
      </div>
      <strong>{value}</strong>
      <small>{hint}</small>
    </article>
  );
}

function PaymentStatus({ order }) {
  const tone = order.payment_status === 'PAID' ? 'a-payment-paid'
    : order.payment_status === 'UNPAID' ? 'a-payment-unpaid' : '';
  return <span className={`a-payment-status ${tone}`}>{statusLabel(order)}</span>;
}

// Existing page component, with a browser-native accessible dialog styled by our CSS.
function PaymentOrderDetails({ order, onClose, onPaid }) {
  const dialog = useRef(null);
  const busyRef = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function confirm() {
    if (busyRef.current || !eligible(order)) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const updated = await confirmCounterPayment(order.order_id);
      onPaid(updated);
      setConfirming(false);
    } catch (err) {
      setError(err.message || 'Unable to confirm payment.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="card a-payment-record-dialog"
      aria-labelledby="payment-order-heading"
      onCancel={event => { event.preventDefault(); if (!busyRef.current) onClose(); }}
    >
      <div className="admin-payment-dialog-header">
        <div>
          <span className="eyebrow">PAYMENT INFORMATION</span>
          <h2 id="payment-order-heading">{order.order_number || `#${order.order_id}`}</h2>
        </div>
        <button type="button" className="admin-dialog-close" disabled={busy} onClick={onClose} aria-label="Close">×</button>
      </div>
      <div className="admin-payment-meta" style={{ marginTop: 20 }}>
        <div><span>Table</span><strong>{order.table_id == null ? '—' : `Table ID ${order.table_id}`}</strong></div>
        <div><span>Ordered at</span><strong>{formatDate(order.ordered_at)}</strong></div>
        <div><span>Order status</span><strong>{order.status}</strong></div>
        <div><span>Payment method</span><strong>{methodLabel(order)}</strong></div>
        <div><span>Payment status</span><strong>{statusLabel(order)}</strong></div>
        <div><span>Paid at</span><strong>{formatDate(order.paid_at)}</strong></div>
      </div>
      <div className="admin-receipt-total"><span>Order amount (USD)</span><strong>{money(order.total_amount)}</strong></div>
      {order.payment_method === 'CARD' && <p className="admin-receipt-notice">Simulated card payment — no real charge.{order.card_last4 ? ` Card ending ${order.card_last4}.` : ''}</p>}
      {order.status === 'CANCELLED' && <p className="muted">Cancelled orders cannot be confirmed here.</p>}
      {confirming && eligible(order) && (
        <div className="a-payment-confirm-note">
          <strong>Confirm counter payment?</strong>
          <p>Confirm only after the restaurant has received {money(order.total_amount)} from the customer. This records the payment; it does not charge the customer.</p>
        </div>
      )}
      {error && <p className="admin-image-error" role="alert">{error}</p>}
      <div className="admin-form-actions">
        <button type="button" className="btn btn-outline" autoFocus disabled={busy} onClick={confirming ? () => { setConfirming(false); setError(''); } : onClose}>{confirming ? 'Cancel' : 'Close'}</button>
        {eligible(order) && <button type="button" className="btn btn-primary" disabled={busy} onClick={confirming ? confirm : () => setConfirming(true)}>{busy ? 'Recording…' : confirming ? 'Confirm Payment' : 'Mark as Paid'}</button>}
      </div>
    </dialog>
  );
}

export default function PaymentManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getPaymentRecords(controller.signal)
      .then(records => {
        if (!controller.signal.aborted) {
          setOrders(records.sort((a, b) => b.order_id - a.order_id));
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setOrders([]);
          setError(err.message || 'Unable to retrieve payment records.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refreshKey]);

  const activeOrders = orders.filter(order => order.status !== 'CANCELLED');
  const paidOrders = activeOrders.filter(order => order.payment_status === 'PAID');
  const unpaidOrders = activeOrders.filter(order => order.payment_status === 'UNPAID');
  const sum = records => records.reduce((total, order) => total + Math.round(Number(order.total_amount || 0) * 100), 0) / 100;
  const display = value => loading ? '...' : error ? '—' : value;
  const query = search.trim().toLowerCase();
  const filteredOrders = orders.filter(order => (
    (!query || [order.order_number, order.order_id, order.table_id].some(value => String(value ?? '').toLowerCase().includes(query))) &&
    (statusFilter === 'All' || order.payment_status === statusFilter) &&
    (methodFilter === 'All' || order.payment_method === methodFilter)
  ));
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selected = orders.find(order => order.order_id === selectedPayment);

  function resetFilters() {
    setSearch('');
    setStatusFilter('All');
    setMethodFilter('All');
    setPage(1);
  }

  function refreshOrders() {
    setNotice('');
    setSelectedPayment(null);
    setRefreshKey(previous => previous + 1);
  }

  function handlePaid(updated) {
    setOrders(previous => previous.map(order => order.order_id === updated.order_id ? updated : order));
    setNotice(`Payment recorded for ${updated.order_number || `#${updated.order_id}`}.`);
  }

  return (
    <section className="a-payments-page">
      <header className="a-payments-heading">
        <div>
          <span className="eyebrow">FINANCIAL OVERVIEW</span>
          <h1>Payment Management</h1>
          <p>Review recorded payments and confirm payments received at the counter.</p>
        </div>
        <span className="a-payments-demo">Card payments are simulated</span>
      </header>

      <div className="a-payment-stats">
        <PaymentStat label="Total Order Value" value={display(money(sum(activeOrders)))} hint="All non-cancelled orders (USD)" icon="bag" tone="green" />
        <PaymentStat label="Paid Orders" value={display(paidOrders.length)} hint="Recorded paid orders, including demo cards" icon="check" tone="blue" />
        <PaymentStat label="Unpaid Orders" value={display(unpaidOrders.length)} hint="Recorded unpaid orders" icon="clock" tone="amber" />
        <PaymentStat label="Outstanding" value={display(money(sum(unpaidOrders)))} hint="Recorded unpaid amounts (USD)" icon="alert" tone="purple" />
      </div>

      <section className="card a-payments-panel">
        <div className="a-payments-panel-head">
          <div>
            <h2>Order Payment Overview</h2>
            <p>{loading ? 'Loading payment records...' : `${filteredOrders.length} matching orders`}</p>
          </div>
          <button type="button" className="btn btn-outline btn-small" onClick={refreshOrders} disabled={loading}>
            <Icon name="refresh" size={16} /> Refresh
          </button>
        </div>
        <p className="muted" style={{ marginTop: 14, fontSize: 12 }}>Older orders may have default unpaid counter records. Confirm only payments actually received. Summary excludes cancelled orders.</p>
        {notice && <p role="status" className="muted">{notice}</p>}
        {error && <p role="alert" className="admin-image-error">{error}</p>}
        <div className="a-payments-filters">
          <label className="a-payments-search">
            <Icon name="search" size={19} />
            <input type="search" placeholder="Search order or table..." value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} aria-label="Search orders" />
          </label>
          <select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }} aria-label="Filter payment status">
            <option value="All">All Statuses</option>
            {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={methodFilter} onChange={event => { setMethodFilter(event.target.value); setPage(1); }} aria-label="Filter payment method">
            <option value="All">All Methods</option>
            {Object.entries(methods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="button" className="a-payments-reset" onClick={resetFilters} aria-label="Reset filters" title="Reset filters"><Icon name="refresh" size={19} /></button>
        </div>
        <div className="table-scroll">
          <table className="a-payments-table">
            <thead><tr><th>ORDER</th><th>TABLE</th><th>DATE</th><th>AMOUNT</th><th>METHOD</th><th>STATUS</th><th>ACTION</th></tr></thead>
            <tbody>
              {!loading && !error && visibleOrders.map(order => (
                <tr key={order.order_id}>
                  <td><div className="a-payment-order-cell"><strong>{order.order_number || `#${order.order_id}`}</strong><small>ID: {order.order_id}{order.status === 'CANCELLED' ? ' · Cancelled' : ''}</small></div></td>
                  <td>{order.table_id == null ? '—' : `Table ID ${order.table_id}`}</td>
                  <td className="a-payment-date">{formatDate(order.ordered_at)}</td>
                  <td><strong className="a-payment-amount">{money(order.total_amount)}</strong></td>
                  <td>{methodLabel(order)}</td>
                  <td><PaymentStatus order={order} /></td>
                  <td><button type="button" className="a-payment-details-button" onClick={() => setSelectedPayment(order.order_id)}>{eligible(order) ? 'Review / Confirm' : 'View Details'}<Icon name="chevronRight" size={15} /></button></td>
                </tr>
              ))}
              {(loading || error || !visibleOrders.length) && <tr><td colSpan={7} className="admin-empty">{loading ? 'Loading payment records...' : error ? 'Could not load payment records.' : 'No matching orders found.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="a-payments-table-footer">
          <span>Showing {visibleOrders.length} of {filteredOrders.length} matching orders</span>
          <div className="admin-form-actions" style={{ margin: 0, alignItems: 'center' }}>
            <button type="button" className="btn btn-outline btn-small" disabled={loading || currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span>Page {currentPage} of {totalPages}</span>
            <button type="button" className="btn btn-outline btn-small" disabled={loading || currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </footer>
      </section>
      {selected && <PaymentOrderDetails key={selected.order_id} order={selected} onClose={() => setSelectedPayment(null)} onPaid={handlePaid} />}
    </section>
  );
}
