import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  Plus,
  Users,
  PieChart,
  History,
  Settings,
  Download,
  Trash2,
  Edit3,
  Check,
  X,
  Copy,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  LogOut,
  Search,
  Sparkles,
  Home,
} from 'lucide-react';

const STORAGE_PREFIX = 'dompet_keluarga_room_';

const DEFAULT_CATEGORIES = [
  { id: 'cat-dapur', name: 'Belanja Dapur & Makan', budget: 2500000, color: '#16a34a' },
  { id: 'cat-tagihan', name: 'Listrik, Air & Internet', budget: 1000000, color: '#0284c7' },
  { id: 'cat-anak', name: 'Pendidikan & Anak', budget: 1500000, color: '#9333ea' },
  { id: 'cat-transport', name: 'Transportasi & BBM', budget: 800000, color: '#ea580c' },
  { id: 'cat-kesehatan', name: 'Kesehatan', budget: 500000, color: '#e11d48' },
  { id: 'cat-tabungan', name: 'Tabungan & Sedekah', budget: 1200000, color: '#0d9488' },
  { id: 'cat-rumah', name: 'Kebutuhan Rumah Tangga', budget: 700000, color: '#ca8a04' },
];

const COLOR_PALETTE = [
  '#16a34a',
  '#0284c7',
  '#9333ea',
  '#ea580c',
  '#e11d48',
  '#0d9488',
  '#ca8a04',
  '#4f46e5',
];

function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

function formatNumberInput(value) {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('id-ID').format(Number(digits));
}

function parseFormattedNumber(formatted) {
  const digits = String(formatted).replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

function generateRoomCode() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `RMH-${randomDigits}`;
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function loadRoomData(code) {
  if (!code) return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${code.toUpperCase()}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveRoomData(code, data) {
  if (!code) return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${code.toUpperCase()}`, JSON.stringify(data));
  } catch (err) {
    console.error('Gagal menyimpan data ruang:', err);
  }
}

export default function App() {
  const [roomCode, setRoomCode] = useState(() => {
    return localStorage.getItem('dompet_keluarga_active_code') || '';
  });
  const [role, setRole] = useState(() => {
    return localStorage.getItem('dompet_keluarga_active_role') || 'Suami';
  });

  // Setup screen state
  const [setupTab, setSetupTab] = useState('create'); // 'create' | 'join'
  const [setupRole, setSetupRole] = useState('Suami');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [setupError, setSetupError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Room data state
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [expenses, setExpenses] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());

  // Navigation & modals
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'budget' | 'history' | 'room'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterMember, setFilterMember] = useState('ALL');

  // Add expense form state
  const [amountText, setAmountText] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(DEFAULT_CATEGORIES[0].id);
  const [expenseNote, setExpenseNote] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayDateString());
  const [expenseMember, setExpenseMember] = useState(role);
  const [formError, setFormError] = useState('');

  // Budget editing state
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingBudgetText, setEditingBudgetText] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatBudgetText, setNewCatBudgetText] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0]);

  // Load room when roomCode changes
  useEffect(() => {
    if (!roomCode) return;
    const existing = loadRoomData(roomCode);
    if (existing) {
      setCategories(existing.categories || DEFAULT_CATEGORIES);
      setExpenses(existing.expenses || []);
    } else {
      const initialData = {
        code: roomCode,
        categories: DEFAULT_CATEGORIES,
        expenses: [],
        updatedAt: new Date().toISOString(),
      };
      saveRoomData(roomCode, initialData);
      setCategories(DEFAULT_CATEGORIES);
      setExpenses([]);
    }
  }, [roomCode]);

  // Sync changes to localStorage & cross-tab storage event
  useEffect(() => {
    if (!roomCode) return;
    saveRoomData(roomCode, {
      code: roomCode,
      categories,
      expenses,
      updatedAt: new Date().toISOString(),
    });
  }, [roomCode, categories, expenses]);

  useEffect(() => {
    if (!roomCode) return;
    const handleStorageChange = (event) => {
      if (event.key === `${STORAGE_PREFIX}${roomCode.toUpperCase()}` && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (parsed.categories) setCategories(parsed.categories);
          if (parsed.expenses) setExpenses(parsed.expenses);
        } catch {
          // ignore parse error
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [roomCode]);

  useEffect(() => {
    setExpenseMember(role);
  }, [role]);

  // Available months from expenses + current month
  const availableMonths = useMemo(() => {
    const set = new Set([getCurrentMonthKey()]);
    expenses.forEach((item) => {
      if (item.date && item.date.length >= 7) {
        set.add(item.date.slice(0, 7));
      }
    });
    return Array.from(set).sort().reverse();
  }, [expenses]);

  const monthExpenses = useMemo(() => {
    return expenses.filter((item) => item.date && item.date.startsWith(selectedMonth));
  }, [expenses, selectedMonth]);

  const categoryStats = useMemo(() => {
    return categories.map((cat) => {
      const spent = monthExpenses
        .filter((e) => e.categoryId === cat.id)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const budget = Number(cat.budget) || 0;
      const remaining = budget - spent;
      const percentage = budget > 0 ? Math.round((spent / budget) * 100) : spent > 0 ? 100 : 0;

      let status = 'aman';
      if (percentage >= 100) {
        status = 'overbudget';
      } else if (percentage >= 75) {
        status = 'waspada';
      }

      return {
        ...cat,
        spent,
        remaining,
        percentage,
        status,
      };
    });
  }, [categories, monthExpenses]);

  const totalBudget = useMemo(
    () => categories.reduce((sum, c) => sum + (Number(c.budget) || 0), 0),
    [categories]
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [monthExpenses]
  );

  const totalRemaining = totalBudget - totalSpent;
  const totalPercentage =
    totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : totalSpent > 0 ? 100 : 0;

  const memberTotals = useMemo(() => {
    let suami = 0;
    let istri = 0;
    monthExpenses.forEach((e) => {
      const amt = Number(e.amount) || 0;
      if (e.member === 'Istri') istri += amt;
      else suami += amt;
    });
    return { suami, istri };
  }, [monthExpenses]);

  const filteredExpenses = useMemo(() => {
    return monthExpenses
      .filter((item) => {
        if (filterCategory !== 'ALL' && item.categoryId !== filterCategory) return false;
        if (filterMember !== 'ALL' && item.member !== filterMember) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const catName =
            categories.find((c) => c.id === item.categoryId)?.name.toLowerCase() || '';
          const note = (item.note || '').toLowerCase();
          if (!note.includes(q) && !catName.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  }, [monthExpenses, filterCategory, filterMember, searchQuery, categories]);

  function handleCreateRoom(e) {
    e.preventDefault();
    const newCode = generateRoomCode();
    localStorage.setItem('dompet_keluarga_active_code', newCode);
    localStorage.setItem('dompet_keluarga_active_role', setupRole);
    setRoomCode(newCode);
    setRole(setupRole);
    setSetupError('');
  }

  function handleJoinRoom(e) {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned || cleaned.length < 4) {
      setSetupError('Masukkan Kode Keluarga yang valid (contoh: RMH-123456).');
      return;
    }
    const existing = loadRoomData(cleaned);
    if (!existing) {
      saveRoomData(cleaned, {
        code: cleaned,
        categories: DEFAULT_CATEGORIES,
        expenses: [],
        updatedAt: new Date().toISOString(),
      });
    }
    localStorage.setItem('dompet_keluarga_active_code', cleaned);
    localStorage.setItem('dompet_keluarga_active_role', setupRole);
    setRoomCode(cleaned);
    setRole(setupRole);
    setSetupError('');
  }

  function handleLeaveRoom() {
    localStorage.removeItem('dompet_keluarga_active_code');
    setRoomCode('');
    setJoinCodeInput('');
    setSetupError('');
  }

  function handleSwitchRole(newRole) {
    setRole(newRole);
    localStorage.setItem('dompet_keluarga_active_role', newRole);
  }

  function handleCopyCode() {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  function openAddExpenseModal(presetCatId) {
    setAmountText('');
    setSelectedCategoryId(presetCatId || categories[0]?.id || '');
    setExpenseNote('');
    setExpenseDate(getTodayDateString());
    setExpenseMember(role);
    setFormError('');
    setIsAddModalOpen(true);
  }

  function handleAddExpense(e) {
    e.preventDefault();
    const numericAmount = parseFormattedNumber(amountText);
    if (!numericAmount || numericAmount <= 0) {
      setFormError('Nominal pengeluaran harus lebih dari Rp 0.');
      return;
    }
    if (!selectedCategoryId) {
      setFormError('Pilih kategori pengeluaran terlebih dahulu.');
      return;
    }

    const newItem = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: numericAmount,
      categoryId: selectedCategoryId,
      note: expenseNote.trim() || 'Pengeluaran harian',
      date: expenseDate || getTodayDateString(),
      member: expenseMember,
      createdAt: Date.now(),
    };

    setExpenses((prev) => [newItem, ...prev]);
    setIsAddModalOpen(false);
    if (newItem.date && newItem.date.slice(0, 7) !== selectedMonth) {
      setSelectedMonth(newItem.date.slice(0, 7));
    }
  }

  function handleDeleteExpense(id) {
    setExpenses((prev) => prev.filter((item) => item.id !== id));
  }

  function startEditBudget(cat) {
    setEditingCatId(cat.id);
    setEditingBudgetText(formatNumberInput(cat.budget));
  }

  function saveEditBudget(catId) {
    const val = parseFormattedNumber(editingBudgetText);
    setCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, budget: val } : c))
    );
    setEditingCatId(null);
  }

  function handleAddCategory(e) {
    e.preventDefault();
    const trimmed = newCatName.trim();
    const budgetVal = parseFormattedNumber(newCatBudgetText);
    if (!trimmed) return;

    const newCat = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      budget: budgetVal,
      color: newCatColor,
    };
    setCategories((prev) => [...prev, newCat]);
    setNewCatName('');
    setNewCatBudgetText('');
  }

  function handleDeleteCategory(catId) {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((c) => c.id !== catId));
  }

  function handleExportCSV() {
    const headers = ['Tanggal', 'Kategori', 'Keterangan', 'Dicatat Oleh', 'Nominal (IDR)'];
    const rows = filteredExpenses.map((item) => {
      const catName = categories.find((c) => c.id === item.categoryId)?.name || 'Lainnya';
      return [
        item.date,
        `"${catName.replace(/"/g, '""')}"`,
        `"${(item.note || '').replace(/"/g, '""')}"`,
        item.member,
        item.amount,
      ].join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dompet-keluarga-${roomCode}-${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ONBOARDING / ROOM SETUP SCREEN
  if (!roomCode) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-slate-50 text-slate-800 flex flex-col justify-center px-4 py-8">
        <div className="max-w-md w-full mx-auto bg-white rounded-3xl shadow-xl border border-emerald-100 overflow-hidden">
          <div className="bg-emerald-600 px-6 py-7 text-white text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-3">
              <Home className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Dompet Keluarga</h1>
            <p className="text-emerald-100 text-sm mt-1">
              Catat pengeluaran berbasis budget & sinkron 2 HP
            </p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setSetupTab('create');
                  setSetupError('');
                }}
                className={`py-2.5 text-sm font-semibold rounded-lg transition ${
                  setupTab === 'create'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                Buat Ruang Baru
              </button>
              <button
                type="button"
                onClick={() => {
                  setSetupTab('join');
                  setSetupError('');
                }}
                className={`py-2.5 text-sm font-semibold rounded-lg transition ${
                  setupTab === 'join'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                Gabung Kode Pasangan
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Pilih Peran Anda di HP Ini
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['Suami', 'Istri'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSetupRole(r)}
                    className={`py-3 px-4 rounded-xl border-2 font-semibold text-sm flex items-center justify-center gap-2 transition ${
                      setupRole === r
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {setupTab === 'create' ? (
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div className="bg-emerald-50/80 border border-emerald-100 rounded-2xl p-3.5 text-xs text-emerald-900 leading-relaxed">
                  Anda akan mendapatkan <strong>Kode Keluarga</strong> unik (contoh: <code>RMH-123456</code>) beserta 7 kategori budget rumah tangga siap pakai. Bagikan kode tersebut ke HP pasangan.
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold rounded-xl shadow-md shadow-emerald-600/20 transition"
                >
                  Buat Ruang & Dapatkan Kode
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinRoom} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Masukkan Kode Keluarga
                  </label>
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: RMH-482910"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-base uppercase tracking-wider"
                  />
                </div>
                {setupError && (
                  <p className="text-xs text-rose-600 font-medium">{setupError}</p>
                )}
                <button
                  type="submit"
                  className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold rounded-xl shadow-md shadow-emerald-600/20 transition"
                >
                  Gabung Ruang Keluarga
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* Top Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-base text-slate-900 truncate">Dompet Keluarga</h1>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                  {roomCode}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                Masuk sebagai <strong className="text-slate-700">{role}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Pilih Bulan"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-xs font-semibold bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCSV}
              title="Ekspor Laporan CSV"
              className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-2 rounded-lg transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ekspor CSV</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-5">
        {activeTab === 'dashboard' && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Total Budget Bulanan</span>
                <p className="text-xl font-bold text-slate-900 mt-1">{formatRupiah(totalBudget)}</p>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  {categories.length} kategori aktif
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Total Terpakai</span>
                <p className="text-xl font-bold text-slate-900 mt-1">{formatRupiah(totalSpent)}</p>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-1 px-2 py-0.5 rounded-full ${
                    totalPercentage >= 100
                      ? 'bg-rose-100 text-rose-700'
                      : totalPercentage >= 75
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {totalPercentage}% dari budget
                </span>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
                <span className="text-xs font-medium text-slate-500">Sisa Budget</span>
                <p
                  className={`text-xl font-bold mt-1 ${
                    totalRemaining < 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {formatRupiah(totalRemaining)}
                </p>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  {totalRemaining < 0 ? 'Melebihi batas anggaran' : 'Tersedia bulan ini'}
                </span>
              </div>
            </div>

            {/* Suami vs Istri Split & Proportion Bar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Ringkasan Suami vs Istri
                </h2>
                <span className="text-xs text-slate-500">{monthExpenses.length} transaksi</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-sky-50/80 border border-sky-100 rounded-xl p-3">
                  <span className="text-xs font-semibold text-sky-700">Suami</span>
                  <p className="text-base font-bold text-slate-900 mt-0.5">
                    {formatRupiah(memberTotals.suami)}
                  </p>
                </div>
                <div className="bg-pink-50/80 border border-pink-100 rounded-xl p-3">
                  <span className="text-xs font-semibold text-pink-700">Istri</span>
                  <p className="text-base font-bold text-slate-900 mt-0.5">
                    {formatRupiah(memberTotals.istri)}
                  </p>
                </div>
              </div>

              {/* Category Proportion Bar */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                  <span>Proporsi Pemakaian per Kategori</span>
                  <span>{totalPercentage}% terpakai</span>
                </div>
                <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                  {categoryStats.map((cat) => {
                    if (cat.spent <= 0 || totalSpent <= 0) return null;
                    const widthPct = Math.max(2, (cat.spent / totalSpent) * 100);
                    return (
                      <div
                        key={cat.id}
                        style={{ width: `${widthPct}%`, backgroundColor: cat.color }}
                        title={`${cat.name}: ${formatRupiah(cat.spent)}`}
                        className="h-full transition-all duration-300"
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Category Budget Progress List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">Status Budget per Kategori</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('budget')}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Atur Budget →
                </button>
              </div>

              <div className="space-y-2.5">
                {categoryStats.map((cat) => {
                  const barWidth = Math.min(100, Math.max(0, cat.percentage));
                  const statusBadge =
                    cat.status === 'overbudget' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                        <AlertTriangle className="w-3 h-3" /> Overbudget ({cat.percentage}%)
                      </span>
                    ) : cat.status === 'waspada' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        <AlertTriangle className="w-3 h-3" /> Waspada ({cat.percentage}%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" /> Aman ({cat.percentage}%)
                      </span>
                    );

                  const barColorClass =
                    cat.status === 'overbudget'
                      ? 'bg-rose-600'
                      : cat.status === 'waspada'
                      ? 'bg-amber-500'
                      : 'bg-emerald-600';

                  return (
                    <div
                      key={cat.id}
                      className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <h3 className="font-semibold text-sm text-slate-900 truncate">
                            {cat.name}
                          </h3>
                        </div>
                        <div className="shrink-0">{statusBadge}</div>
                      </div>

                      <div className="mt-2.5 flex items-baseline justify-between text-xs">
                        <span className="text-slate-600">
                          Terpakai: <strong className="text-slate-900">{formatRupiah(cat.spent)}</strong>{' '}
                          / {formatRupiah(cat.budget)}
                        </span>
                        <span
                          className={`font-semibold ${
                            cat.remaining < 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          Sisa: {formatRupiah(cat.remaining)}
                        </span>
                      </div>

                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mt-2">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      <div className="mt-2.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => openAddExpenseModal(cat.id)}
                          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Catat di kategori ini
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'budget' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Pengaturan Budget Kategori</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total budget saat ini: <strong className="text-slate-800">{formatRupiah(totalBudget)}</strong>
              </p>

              <form onSubmit={handleAddCategory} className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Nama kategori baru..."
                  className="sm:col-span-5 px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={newCatBudgetText}
                  onChange={(e) => setNewCatBudgetText(formatNumberInput(e.target.value))}
                  placeholder="Budget (Rp)"
                  className="sm:col-span-4 px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <div className="sm:col-span-3 flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {COLOR_PALETTE.slice(0, 4).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewCatColor(hex)}
                        className={`w-5 h-5 rounded-full border ${
                          newCatColor === hex ? 'ring-2 ring-offset-1 ring-slate-800' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="ml-auto px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition"
                  >
                    + Tambah
                  </button>
                </div>
              </form>
            </div>

            <div className="space-y-2.5">
              {categories.map((cat) => {
                const isEditing = editingCatId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 truncate">{cat.name}</p>
                        {!isEditing && (
                          <p className="text-xs text-slate-500">
                            Budget: <strong className="text-slate-700">{formatRupiah(cat.budget)}</strong>
                          </p>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editingBudgetText}
                          onChange={(e) => setEditingBudgetText(formatNumberInput(e.target.value))}
                          className="w-32 px-2.5 py-1.5 text-sm font-semibold rounded-lg border border-emerald-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => saveEditBudget(cat.id)}
                          className="p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                          title="Simpan"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200"
                          title="Batal"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditBudget(cat)}
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                          title="Ubah Budget"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.id)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Hapus Kategori"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari keterangan atau kategori..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
                >
                  <option value="ALL">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterMember}
                  onChange={(e) => setFilterMember(e.target.value)}
                  className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700"
                >
                  <option value="ALL">Suami & Istri</option>
                  <option value="Suami">Hanya Suami</option>
                  <option value="Istri">Hanya Istri</option>
                </select>
              </div>
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center">
                <p className="text-sm font-semibold text-slate-700">Belum ada catatan pengeluaran</p>
                <p className="text-xs text-slate-500 mt-1">
                  Tekan tombol <strong>+</strong> di bawah untuk mencatat pengeluaran pertama Anda.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredExpenses.map((item) => {
                  const cat = categories.find((c) => c.id === item.categoryId);
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                          style={{ backgroundColor: cat?.color || '#64748b' }}
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 truncate">
                            {item.note}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                            <span>{cat?.name || 'Kategori'}</span>
                            <span>•</span>
                            <span>{item.date}</span>
                            <span>•</span>
                            <span
                              className={`font-semibold ${
                                item.member === 'Istri' ? 'text-pink-600' : 'text-sky-700'
                              }`}
                            >
                              {item.member}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-sm text-slate-900">
                          {formatRupiah(item.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'room' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-emerald-700">
                <Sparkles className="w-5 h-5" />
                <h2 className="font-bold text-base text-slate-900">Sinkronisasi 2 HP (Suami & Istri)</h2>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Bagikan <strong>Kode Keluarga</strong> di bawah ini ke HP pasangan Anda, lalu pilih menu{' '}
                <strong>Gabung Kode Pasangan</strong> agar kedua HP terhubung ke ruang anggaran yang sama.
              </p>

              <div className="flex items-center justify-between bg-slate-100 border border-slate-200 rounded-xl px-4 py-3">
                <span className="font-mono text-lg font-bold tracking-wider text-slate-900">
                  {roomCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-300 px-3 py-1.5 rounded-lg transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedCode ? 'Tersalin!' : 'Salin Kode'}
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Peran di HP Ini
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {['Suami', 'Istri'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleSwitchRole(r)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                        role === r
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleLeaveRoom}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-xl transition"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar / Ganti Kode Ruang
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation + Floating Add Button */}
      <nav className="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 px-2 py-1.5">
        <div className="max-w-3xl mx-auto grid grid-cols-5 items-center text-center">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold ${
              activeTab === 'dashboard' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <PieChart className="w-5 h-5 mb-0.5" />
            Ringkasan
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('budget')}
            className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold ${
              activeTab === 'budget' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <Settings className="w-5 h-5 mb-0.5" />
            Budget
          </button>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => openAddExpenseModal()}
              aria-label="Catat Pengeluaran"
              className="w-12 h-12 -mt-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center transition"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold ${
              activeTab === 'history' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <History className="w-5 h-5 mb-0.5" />
            Riwayat
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('room')}
            className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold ${
              activeTab === 'room' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <Users className="w-5 h-5 mb-0.5" />
            Kode 2 HP
          </button>
        </div>
      </nav>

      {/* Add Expense Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Catat Pengeluaran</h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={amountText}
                  onChange={(e) => setAmountText(formatNumberInput(e.target.value))}
                  placeholder="Contoh: 50.000"
                  className="w-full px-4 py-3 text-lg font-bold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Kategori Budget
                </label>
                <select
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Dicatat Oleh
                  </label>
                  <select
                    value={expenseMember}
                    onChange={(e) => setExpenseMember(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Suami">Suami</option>
                    <option value="Istri">Istri</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={expenseNote}
                  onChange={(e) => setExpenseNote(e.target.value)}
                  placeholder="Contoh: Belanja sayur & ayam di pasar"
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600">{formError}</p>
              )}

              <button
                type="submit"
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-md shadow-emerald-600/20 transition"
              >
                Simpan Pengeluaran
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}