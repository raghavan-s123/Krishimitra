
import React, { useEffect, useState } from 'react';
import axios from '../api/axios';

const CATEGORIES = [
  'FERTILIZER',
  'SEEDS',
  'LABOUR',
  'IRRIGATION',
  'PESTICIDE',
  'TRANSPORT',
  'EQUIPMENT',
  'OTHER',
  'CROP_SALE',
];

const today = new Date().toISOString().split('T')[0];

const initialForm = {
  transactionType: 'EXPENSE',
  amount: '',
  category: 'FERTILIZER',
  cropName: '',
  description: '',
  transactionDate: today,
};

const cardStyle = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 14,
  padding: 20,
  boxShadow: 'var(--shadow-soft)',
};

const inputStyle = {
  width: '100%',
  padding: '11px 12px',
  marginTop: 6,
  border: '1px solid var(--color-border)',
  borderRadius: 8,
  background: 'var(--color-input-bg)',
  color: 'var(--color-text)',
  boxSizing: 'border-box',
  fontSize: 14,
};

const buttonStyle = {
  padding: '11px 18px',
  border: 'none',
  borderRadius: 8,
  background: 'linear-gradient(135deg, #2E7D32, #66BB6A)',
  color: '#fff',
  cursor: 'pointer',
  fontWeight: 600,
};

const labelStyle = {
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--color-text)',
};

const monthNames = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',
];

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function FinancialCards({ report }) {
  return (
    <div className="grid grid-3" style={{ gap: 14 }}>
      <div style={cardStyle}>
        <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
          Total Expenses
        </span>
        <h2 style={{ color: 'var(--color-danger)', marginBottom: 0 }}>
          {formatCurrency(report.totalExpenses)}
        </h2>
      </div>

      <div style={cardStyle}>
        <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
          Total Income
        </span>
        <h2 style={{ color: 'var(--color-success)', marginBottom: 0 }}>
          {formatCurrency(report.totalIncome)}
        </h2>
      </div>

      <div style={cardStyle}>
        <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
          Estimated Profit
        </span>
        <h2
          style={{
            color: Number(report.estimatedProfit) >= 0
              ? 'var(--color-primary)'
              : 'var(--color-danger)',
            marginBottom: 0,
          }}
        >
          {formatCurrency(report.estimatedProfit)}
        </h2>
      </div>
    </div>
  );
}

export default function FarmExpenses() {
  const currentYear = new Date().getFullYear();

  const [summary, setSummary] = useState({
    totalExpenses: 0,
    totalIncome: 0,
    estimatedProfit: 0,
    transactionCount: 0,
  });

  const [transactions, setTransactions] = useState([]);
  const [cropExpenses, setCropExpenses] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );
  const [selectedMonthYear, setSelectedMonthYear] = useState(currentYear);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [showMonthlyReport, setShowMonthlyReport] = useState(false);

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [yearlyReport, setYearlyReport] = useState(null);
  const [yearlyLoading, setYearlyLoading] = useState(false);
  const [showYearlyReport, setShowYearlyReport] = useState(false);

  const years = Array.from(
    { length: 10 },
    (_, index) => currentYear - index
  );

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setPageLoading(true);
    setError('');

    try {
      const [
        summaryResponse,
        transactionResponse,
        cropResponse,
      ] = await Promise.all([
        axios.get('/transactions/summary'),
        axios.get('/transactions'),
        axios.get('/transactions/crop-wise'),
      ]);

      setSummary(summaryResponse.data);
      setTransactions(transactionResponse.data);
      setCropExpenses(cropResponse.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not load farm transaction information.'
      );
    } finally {
      setPageLoading(false);
    }
  };

  const loadMonthlyReport = async () => {
    setMonthlyLoading(true);
    setError('');

    try {
      const response = await axios.get('/transactions/monthly-report', {
        params: {
          year: selectedMonthYear,
          month: selectedMonth,
        },
      });

      setMonthlyReport(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not load the monthly report.'
      );
      setMonthlyReport(null);
    } finally {
      setMonthlyLoading(false);
    }
  };

  const loadYearlyReport = async () => {
    setYearlyLoading(true);
    setError('');

    try {
      const response = await axios.get('/transactions/yearly-report', {
        params: { year: selectedYear },
      });

      setYearlyReport(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not load the yearly report.'
      );
      setYearlyReport(null);
    } finally {
      setYearlyLoading(false);
    }
  };

  const handleMonthlyReport = async () => {
    if (showMonthlyReport) {
      setShowMonthlyReport(false);
      return;
    }

    setShowYearlyReport(false);
    setShowMonthlyReport(true);
    await loadMonthlyReport();
  };

  const handleYearlyReport = async () => {
    if (showYearlyReport) {
      setShowYearlyReport(false);
      return;
    }

    setShowMonthlyReport(false);
    setShowYearlyReport(true);
    await loadYearlyReport();
  };

  const refreshVisibleReports = async () => {
    const tasks = [];

    if (showMonthlyReport) tasks.push(loadMonthlyReport());
    if (showYearlyReport) tasks.push(loadYearlyReport());

    await Promise.all(tasks);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleTypeChange = (event) => {
    const transactionType = event.target.value;

    setForm((previous) => ({
      ...previous,
      transactionType,
      category: transactionType === 'INCOME'
        ? 'CROP_SALE'
        : 'FERTILIZER',
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await axios.post('/transactions', {
        ...form,
        amount: Number(form.amount),
        cropName: form.cropName.trim() || null,
        description: form.description.trim(),
      });

      setForm(initialForm);
      setMessage('Transaction saved successfully!');

      await loadDashboard();
      await refreshVisibleReports();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not save the transaction.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) {
      return;
    }

    setError('');
    setMessage('');

    try {
      await axios.delete(`/transactions/${id}`);

      setMessage('Transaction deleted successfully!');

      await loadDashboard();
      await refreshVisibleReports();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not delete the transaction.'
      );
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>

      {/* Page heading */}
      <div style={{ marginBottom: 24 }}>
        <h1
          className="font-display"
          style={{
            fontSize: 26,
            color: 'var(--color-primary)',
            marginBottom: 6,
          }}
        >
          💸 Farm Expense Tracker
        </h1>

        <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
          Track your farm expenses, income and estimated profit.
        </p>
      </div>

      {/* Messages */}
      {error && (
        <div
          style={{
            background: 'rgba(229, 57, 53, 0.15)',
            color: 'var(--color-danger)',
            border: '1px solid rgba(229, 57, 53, 0.35)',
            padding: 12,
            borderRadius: 8,
            marginBottom: 16,
          }}
        >
          {error}
        </div>
      )}

      {message && (
        <div
          style={{
            background: 'rgba(67, 160, 71, 0.15)',
            color: 'var(--color-primary)',
            border: '1px solid rgba(67, 160, 71, 0.35)',
            padding: 12,
            borderRadius: 8,
            marginBottom: 16,
          }}
        >
          {message}
        </div>
      )}

      {pageLoading ? (
        <div style={cardStyle}>Loading farm financial information...</div>
      ) : (
        <>
          {/* Financial summary */}
          <div
            className="grid grid-4"
            style={{ marginBottom: 24 }}
          >
            <div style={cardStyle}>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                Total Expenses
              </span>
              <div style={{
                fontSize: 22,
                fontWeight: 700,
                color: 'var(--color-danger)',
                marginTop: 6,
              }}>
                {formatCurrency(summary.totalExpenses)}
              </div>
            </div>

            <div style={cardStyle}>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                Total Income
              </span>
              <div style={{
                fontSize: 22,
                fontWeight: 700,
                color: 'var(--color-success)',
                marginTop: 6,
              }}>
                {formatCurrency(summary.totalIncome)}
              </div>
            </div>

            <div style={cardStyle}>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                Estimated Profit
              </span>
              <div style={{
                fontSize: 22,
                fontWeight: 700,
                color: Number(summary.estimatedProfit) >= 0
                  ? 'var(--color-primary)'
                  : 'var(--color-danger)',
                marginTop: 6,
              }}>
                {formatCurrency(summary.estimatedProfit)}
              </div>
            </div>

            <div style={cardStyle}>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                Transactions
              </span>
              <div style={{
                fontSize: 22,
                fontWeight: 700,
                color: 'var(--color-text)',
                marginTop: 6,
              }}>
                {summary.transactionCount}
              </div>
            </div>
          </div>

          {/* Monthly report */}
          <div style={{ ...cardStyle, marginBottom: 24 }}>
            <h3 className="font-display">📅 Monthly Financial Report</h3>

            <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
              View expenses, income and estimated profit for a selected month.
            </p>

            <div style={{
              display: 'flex',
              gap: 12,
              flexWrap: 'wrap',
              alignItems: 'end',
              marginBottom: 20,
            }}>
              <div style={{ minWidth: 150 }}>
                <label style={labelStyle}>Select Month</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  style={inputStyle}
                >
                  {monthNames.map((month, index) => (
                    <option key={month} value={index + 1}>
                      {month}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ minWidth: 120 }}>
                <label style={labelStyle}>Select Year</label>
                <select
                  value={selectedMonthYear}
                  onChange={(e) => setSelectedMonthYear(Number(e.target.value))}
                  style={inputStyle}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleMonthlyReport}
                disabled={monthlyLoading}
                style={buttonStyle}
              >
                {monthlyLoading
                  ? 'Loading...'
                  : showMonthlyReport
                    ? 'Hide Monthly Report'
                    : 'View Monthly Report'}
              </button>
            </div>

            {showMonthlyReport && (
              monthlyLoading ? (
                <p>Loading monthly report...</p>
              ) : monthlyReport ? (
                <>
                  <h4>
                    {monthNames[monthlyReport.month - 1]} {monthlyReport.year}
                  </h4>

                  <FinancialCards report={monthlyReport} />

                  <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
                    Total transactions: {monthlyReport.transactionCount}
                  </p>
                </>
              ) : (
                <p>No monthly report available.</p>
              )
            )}
          </div>

          {/* Yearly report */}
          <div style={{ ...cardStyle, marginBottom: 24 }}>
            <h3 className="font-display">📊 Yearly Financial Report</h3>

            <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
              View annual income, expenses, profit and monthly breakdown.
            </p>

            <div style={{
              display: 'flex',
              gap: 12,
              alignItems: 'end',
              flexWrap: 'wrap',
              marginBottom: 20,
            }}>
              <div style={{ minWidth: 150 }}>
                <label style={labelStyle}>Select Year</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  style={inputStyle}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleYearlyReport}
                disabled={yearlyLoading}
                style={buttonStyle}
              >
                {yearlyLoading
                  ? 'Loading...'
                  : showYearlyReport
                    ? 'Hide Yearly Report'
                    : 'View Yearly Report'}
              </button>
            </div>

            {showYearlyReport && (
              yearlyLoading ? (
                <p>Loading yearly report...</p>
              ) : yearlyReport ? (
                <>
                  <h4>Financial Summary – {yearlyReport.year}</h4>

                  <FinancialCards report={yearlyReport} />

                  <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
                    Total transactions: {yearlyReport.transactionCount}
                  </p>

                  <h4 style={{ marginTop: 24 }}>
                    Month-by-Month Breakdown
                  </h4>

                  <div style={{ overflowX: 'auto' }}>
                    <table style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      minWidth: 650,
                      fontSize: 13,
                      color: 'var(--color-text)',
                    }}>
                      <thead>
                        <tr style={{
                          borderBottom: '2px solid var(--color-border)',
                          textAlign: 'left',
                        }}>
                          {['Month', 'Expenses', 'Income', 'Profit', 'Transactions'].map((heading) => (
                            <th key={heading} style={{ padding: 12 }}>
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {(yearlyReport.monthlyBreakdown || []).map((item) => (
                          <tr
                            key={item.month}
                            style={{ borderBottom: '1px solid var(--color-border)' }}
                          >
                            <td style={{ padding: 12 }}>
                              {monthNames[item.month - 1]}
                            </td>
                            <td style={{ padding: 12, color: 'var(--color-danger)' }}>
                              {formatCurrency(item.totalExpenses)}
                            </td>
                            <td style={{ padding: 12, color: 'var(--color-success)' }}>
                              {formatCurrency(item.totalIncome)}
                            </td>
                            <td style={{ padding: 12 }}>
                              {formatCurrency(item.estimatedProfit)}
                            </td>
                            <td style={{ padding: 12 }}>
                              {item.transactionCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p>No yearly report available.</p>
              )
            )}
          </div>

          {/* Add transaction */}
          <div style={{ ...cardStyle, marginBottom: 24 }}>
            <h3 className="font-display">➕ Add Transaction</h3>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-2" style={{ gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={labelStyle}>Transaction Type</label>
                  <select
                    name="transactionType"
                    value={form.transactionType}
                    onChange={handleTypeChange}
                    style={inputStyle}
                  >
                    <option value="EXPENSE">Expense</option>
                    <option value="INCOME">Income</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Amount (₹)</label>
                  <input
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={handleFormChange}
                    placeholder="Enter amount"
                    min="0.01"
                    step="0.01"
                    required
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={labelStyle}>Category</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleFormChange}
                  style={inputStyle}
                  required
                >
                  {CATEGORIES
                    .filter((category) =>
                      form.transactionType === 'INCOME'
                        ? category === 'CROP_SALE'
                        : category !== 'CROP_SALE'
                    )
                    .map((category) => (
                      <option key={category} value={category}>
                        {category.replace('_', ' ')}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-2" style={{ gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={labelStyle}>Crop Name (optional)</label>
                  <input
                    type="text"
                    name="cropName"
                    value={form.cropName}
                    onChange={handleFormChange}
                    placeholder="Example: Paddy"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Transaction Date</label>
                  <input
                    type="date"
                    name="transactionDate"
                    value={form.transactionDate}
                    onChange={handleFormChange}
                    required
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Notes / Description</label>
                <input
                  type="text"
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  placeholder="Add transaction details"
                  maxLength={500}
                  style={inputStyle}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  ...buttonStyle,
                  width: '100%',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                {loading ? 'Saving...' : 'Save Transaction'}
              </button>
            </form>
          </div>

          {/* Crop-wise expenses */}
          <div style={{ ...cardStyle, marginBottom: 24 }}>
            <h3 className="font-display">🌾 Crop-wise Expense Breakdown</h3>

            {cropExpenses.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)' }}>
                No crop-wise expenses recorded yet.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {cropExpenses.map((item, index) => (
                  <div
                    key={item.cropName || index}
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: 'var(--color-input-bg)',
                      border: '1px solid var(--color-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <span style={{ fontWeight: 600, color: 'var(--color-text)' }}>
                      {item.cropName || 'General'}
                    </span>

                    <strong style={{ color: 'var(--color-primary)' }}>
                      {formatCurrency(item.totalExpense ?? item.totalAmount)}
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent transactions */}
          <div style={{ ...cardStyle, marginBottom: 24 }}>
            <h3 className="font-display">📋 Recent Transactions</h3>

            {transactions.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)' }}>
                No transactions recorded yet.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  minWidth: 750,
                  fontSize: 13,
                  color: 'var(--color-text)',
                }}>
                  <thead>
                    <tr style={{
                      borderBottom: '2px solid var(--color-border)',
                      textAlign: 'left',
                    }}>
                      {[
                        'Date', 'Type', 'Category', 'Crop',
                        'Description', 'Amount', 'Action',
                      ].map((heading) => (
                        <th key={heading} style={{
                          padding: '12px 10px',
                          color: 'var(--color-text-muted)',
                          whiteSpace: 'nowrap',
                        }}>
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {transactions.map((transaction) => (
                      <tr
                        key={transaction.id}
                        style={{ borderBottom: '1px solid var(--color-border)' }}
                      >
                        <td style={{ padding: '12px 10px' }}>
                          {transaction.transactionDate}
                        </td>

                        <td style={{ padding: '12px 10px' }}>
                          <span style={{
                            color: transaction.transactionType === 'INCOME'
                              ? 'var(--color-success)'
                              : 'var(--color-danger)',
                            fontWeight: 600,
                          }}>
                            {transaction.transactionType}
                          </span>
                        </td>

                        <td style={{ padding: '12px 10px' }}>
                          {transaction.category}
                        </td>

                        <td style={{ padding: '12px 10px' }}>
                          {transaction.cropName || '—'}
                        </td>

                        <td style={{ padding: '12px 10px' }}>
                          {transaction.description || '—'}
                        </td>

                        <td style={{
                          padding: '12px 10px',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          color: transaction.transactionType === 'INCOME'
                            ? 'var(--color-success)'
                            : 'var(--color-danger)',
                        }}>
                          {transaction.transactionType === 'INCOME' ? '+' : '-'}
                          {formatCurrency(transaction.amount)}
                        </td>

                        <td style={{ padding: '12px 10px' }}>
                          <button
                            type="button"
                            onClick={() => handleDelete(transaction.id)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: 'var(--color-danger)',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
