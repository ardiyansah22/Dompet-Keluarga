import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  Users,
  Copy,
  Check,
  PieChart,
  History,
  Download,
  LogOut,
  Palette,
  FolderPlus,
} from 'lucide-react';

const STORAGE_PREFIX = 'dompet_keluarga_v2_';

const COLOR_PRESETS = [
  '#16a34a',
  '#0ea5e9',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
  '#6366f1',
  '#64748b',
];

const DEFAULT_CATEGORIES = [
  { id: 'cat-makan', name: 'Kebutuhan Dapur & Makan', budget: 2000000, color: '#16a34a' },
  { id: 'cat-tagihan', name: 'Listrik, Air & Internet', budget: 800000, color: '#0ea5e9' },
  { id: 'cat-transport', name: 'Transportasi & BBM', budget: 750000, color: '#f59e0b' },
];

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'RMH-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export default function App() {
  const [roomCode, setRoomCode] = useState(() => localStorage.getItem(`${STORAGE_PREFIX}active_room`) || '');
  const [role, setRole] = useState(() => localStorage.getItem(`${STORAGE_PREFIX}active_role`) || 'Suami');
  const [mode, setMode] = useState('create'); // 'create' | 'join'
  const [joinInput, setJoinInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('budget'); // 'budget' | 'history'

  const [roomData, setRoomData] = useState(() => {
    if (!roomCode) return null;
    const saved = localStorage.getItem(`${STORAGE_PREFIX}room_${roomCode}`);
    return saved ? JSON.parse(saved) : null;
  });

  // Form tambah kategori (tanpa batas jumlah & warna bebas)
  const [newCatName, setNewCatName] = useState('');
  const [newCatBudget, setNewCatBudget] = useState('');
  const [newCatColor, setNewCatColor] = useState('#16a34a');

  // Form tambah pengeluaran
  const [expenseCategoryId, setExpenseCategoryId] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseNote, setExpenseNote] = useState('');

  useEffect(() => {
    if (roomCode) {
      localStorage.setItem(`${STORAGE_PREFIX}active_room`, roomCode);
    } else {
      localStorage.removeItem(`${STORAGE_PREFIX}active_room`);
    }
  }, [roomCode]);

  useEffect(() => {
    if (role) {
      localStorage.setItem(`${STORAGE_PREFIX}active_role`, role);
    }
  }, [role]);

  useEffect(() => {
    if (roomCode && roomData) {
      localStorage.setItem(`${STORAGE_PREFIX}room_${roomCode}`, JSON.stringify(roomData));
    }
  }, [roomCode, roomData]);

  useEffect(() => {
    const syncStorage = (e) => {
      if (roomCode && e.key === `${STORAGE_PREFIX}room_${roomCode}` && e.newValue) {
        setRoomData(JSON.parse(e.newValue));
      }
    };
    window.addEventListener('storage', syncStorage);
    return () => window.removeEventListener('storage', syncStorage);
  }, [roomCode]);

  useEffect(() => {
    if (roomData?.categories?.length && !expenseCategoryId) {
      setExpenseCategoryId(roomData.categories[0].id);
    }
  }, [roomData, expenseCategoryId]);

  const handleCreateRoom = () => {
    const code = generateRoomCode();
    const initialData = {
      code,
      createdAt: new Date().toISOString(),
      categories: DEFAULT_CATEGORIES,
      expenses: [],
    };
    setRoomCode(code);
    setRoomData(initialData);
    setExpenseCategoryId(DEFAULT_CATEGORIES[0].id);
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    const cleanCode = joinInput.trim().toUpperCase();
    if (!cleanCode) return;

    const existing = localStorage.getItem(`${STORAGE_PREFIX}room_${cleanCode}`);
    if (existing) {
      const parsed = JSON.parse(existing);
      setRoomCode(cleanCode);
      setRoomData(parsed);
      setExpenseCategoryId(parsed.categories?.[0]?.id || '');
    } else {
      const newJoinedData = {
        code: cleanCode,
        createdAt: new Date().toISOString(),
        categories: DEFAULT_CATEGORIES,
        expenses: [],
      };
      setRoomCode(cleanCode);
      setRoomData(newJoinedData);
      setExpenseCategoryId(DEFAULT_CATEGORIES[0].id);
    }
    setJoinInput('');
  };

  const handleLeaveRoom = () => {
    setRoomCode('');
    setRoomData(null);
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Tambah kategori baru tanpa batasan jumlah
  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmedName = newCatName.trim();
    const numericBudget = Number(newCatBudget);
    if (!trimmedName || Number.isNaN(numericBudget) || numericBudget < 0) return;

    const newCat = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      budget: numericBudget,
      color: newCatColor || '#16a34a',
    };

    setRoomData((prev) => {
      const updated = {
        ...prev,
        categories: [...(prev?.categories || []), newCat],
      };
      if (!expenseCategoryId) {
        setExpenseCategoryId(newCat.id);
      }
      return updated;
    });

    setNewCatName('');
    setNewCatBudget('');
  };

  // Ubah warna kategori yang sudah ada secara bebas
  const handleUpdateCategoryColor = (catId, color) => {
    setRoomData((prev) => ({
      ...prev,
      categories: (prev?.categories || []).map((c) =>
        c.id === catId ? { ...c, color } : c
      ),
    }));
  };

  // Hapus kategori
  const handleDeleteCategory = (catId) => {
    setRoomData((prev) => {
      const filtered = (prev?.categories || []).filter((c) => c.id !== catId);
      if (expenseCategoryId === catId) {
        setExpenseCategoryId(filtered[0]?.id || '');
      }
      return {
        ...prev,
        categories: filtered,
      };
    });
  };

  // Tambah pengeluaran
  const handleAddExpense = (e) => {
    e.preventDefault();
    const numericAmount = Number(expenseAmount);
    if (!expenseCategoryId || Number.isNaN(numericAmount) || numericAmount <= 0) return;

    const newExp = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      categoryId: expenseCategoryId,
      amount: numericAmount,
      note: expenseNote.trim(),
      actor: role,
      createdAt: new Date().toISOString(),
    };

    setRoomData((prev) => ({
      ...prev,
      expenses: [newExp, ...(prev?.expenses || [])],
    }));

    setExpenseAmount('');
    setExpenseNote('');
  };

  const handleDeleteExpense = (expId) => {
    setRoomData((prev) => ({
      ...prev,
      expenses: (prev?.expenses || []).filter((item) => item.id !== expId),
    }));
  };

  const categoryStats = useMemo(() => {
    const categories = roomData?.categories || [];
    const expenses = roomData?.expenses || [];

    return categories.map((cat) => {
      const spent = expenses
        .filter((ex) => ex.categoryId === cat.id)
        .reduce((sum, ex) => sum + Number(ex.amount || 0), 0);
      const remaining = Number(cat.budget || 0) - spent;
      const ratio = cat.budget > 0 ? Math.min(100, Math.round((spent / cat.budget) * 100)) : 0;
      return { ...cat, spent, remaining, ratio };
    });
  }, [roomData]);

  const totalBudget = useMemo(
    () => (roomData?.categories || []).reduce((sum, c) => sum + Number(c.budget || 0), 0),
    [roomData]
  );

  const totalSpent = useMemo(
    () => (roomData?.expenses || []).reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [roomData]
  );

  const handleExportCSV = () => {
    const categories = roomData?.categories || [];
    const expenses = roomData?.expenses || [];
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

    const rows = [
      ['Tanggal', 'Peran', 'Kategori', 'Catatan', 'Nominal'],
      ...expenses.map((ex) => [
        new Date(ex.createdAt).toLocaleString('id-ID'),
        ex.actor || role,
        catMap[ex.categoryId] || 'Lainnya',
        `"${(ex.note || '').replace(/"/g, '""')}"`,
        ex.amount,
      ]),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((r) => r.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `dompet-keluarga-${roomCode || 'export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!roomCode || !roomData) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-green-600 text-white p-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center mx-auto mb-3">
              <Wallet className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold">Dompet Keluarga</h1>
            <p className="text-sm text-green-100 mt-1">
              Catat pengeluaran berbasis budget & sinkron 2 HP
            </p>
          </div>

          <div className="p-5 space-y-5">
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMode('create')}
                className={`py-2 px-3 rounded-lg text-sm font-medium transition ${
                  mode === 'create'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Buat Ruang Baru
              </button>
              <button
                type="button"
                onClick={() => setMode('join')}
                className={`py-2 px-3 rounded-lg text-sm font-medium transition ${
                  mode === 'join'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Gabung Kode Pasangan
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Pilih Peran Anda di HP Ini
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {['Suami', 'Istri'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition ${
                      role === item
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'create' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Buat kode ruang baru, lalu bagikan kodenya ke pasangan agar bisa memakai kode ruang yang sama.
                </p>
                <button
                  type="button"
                  onClick={handleCreateRoom}
                  className="w-full py-3 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition"
                >
                  Buat Ruang Baru
                </button>
              </div>
            ) : (
              <form onSubmit={handleJoinRoom} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Masukkan Kode Keluarga
                  </label>
                  <input
                    type="text"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value)}
                    placeholder="Contoh: RMH-A1B2C3"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition"
                >
                  Masuk ke Ruang
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const totalRemaining = totalBudget - totalSpent;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-12">
      {/* Header */}
      <header className="bg-green-600 text-white sticky top-0 z-20 shadow-xs">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base">Dompet Keluarga</h1>
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{role}</span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-green-100 font-mono">Kode: {roomCode}</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="text-xs bg-white/15 hover:bg-white/25 px-1.5 py-0.5 rounded flex items-center gap-1"
                title="Salin kode"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Tersalin' : 'Salin'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs flex items-center gap-1"
              title="Ekspor CSV"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">CSV</span>
            </button>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs flex items-center gap-1"
              title="Keluar ruang"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-5">
        {/* Ringkasan */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Budget</p>
            <p className="text-lg font-bold text-slate-900 mt-1">{formatRupiah(totalBudget)}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Total Terpakai</p>
            <p className="text-lg font-bold text-rose-600 mt-1">{formatRupiah(totalSpent)}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">Sisa Budget</p>
            <p
              className={`text-lg font-bold mt-1 ${
                totalRemaining < 0 ? 'text-rose-600' : 'text-green-600'
              }`}
            >
              {formatRupiah(totalRemaining)}
            </p>
          </div>
        </section>

        {/* Form Catat Pengeluaran */}
        <section className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
          <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Plus className="w-4 h-4 text-green-600" />
            Catat Pengeluaran Baru
          </h2>
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={expenseCategoryId}
              onChange={(e) => setExpenseCategoryId(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {categoryStats.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="1"
              step="any"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              placeholder="Nominal (Rp)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />

            <input
              type="text"
              value={expenseNote}
              onChange={(e) => setExpenseNote(e.target.value)}
              placeholder="Catatan (opsional)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />

            <button
              type="submit"
              className="py-2.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition"
            >
              Simpan
            </button>
          </form>
        </section>

        {/* Navigasi Tab */}
        <div className="flex gap-2 bg-slate-200/70 p-1 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('budget')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === 'budget'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PieChart className="w-4 h-4" />
            Kategori & Budget ({categoryStats.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            Riwayat ({(roomData.expenses || []).length})
          </button>
        </div>

        {activeTab === 'budget' ? (
          <div className="space-y-4">
            {/* Tambah Kategori Tanpa Batas & Warna Bebas */}
            <section className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-green-600" />
                  Tambah Kategori (Tanpa Batas Jumlah)
                </h2>
                <span className="text-xs text-slate-500">
                  Total kategori: {categoryStats.length}
                </span>
              </div>

              <form onSubmit={handleAddCategory} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Nama kategori baru"
                    className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newCatBudget}
                    onChange={(e) => setNewCatBudget(e.target.value)}
                    placeholder="Budget (Rp)"
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                {/* Pilihan warna bebas: preset + color picker custom */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500 flex items-center gap-1 mr-1">
                      <Palette className="w-3.5 h-3.5" />
                      Warna:
                    </span>
                    {COLOR_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewCatColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full border-2 transition ${
                          newCatColor.toLowerCase() === hex.toLowerCase()
                            ? 'border-slate-900 scale-110'
                            : 'border-white shadow-xs'
                        }`}
                        title={hex}
                      />
                    ))}
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 ml-1 cursor-pointer">
                      <input
                        type="color"
                        value={newCatColor}
                        onChange={(e) => setNewCatColor(e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border border-slate-300 bg-transparent p-0.5"
                      />
                      <span>Bebas</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
                  >
                    + Tambah Kategori
                  </button>
                </div>
              </form>
            </section>

            {/* Daftar Kategori */}
            <section className="space-y-3">
              {categoryStats.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
                  Belum ada kategori. Tambahkan kategori pertama Anda di atas.
                </div>
              ) : (
                categoryStats.map((cat) => (
                  <div
                    key={cat.id}
                    className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color || '#16a34a' }}
                        />
                        <h3 className="font-semibold text-sm text-slate-900 truncate">
                          {cat.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="color"
                          value={cat.color || '#16a34a'}
                          onChange={(e) => handleUpdateCategoryColor(cat.id, e.target.value)}
                          title="Ubah warna kategori"
                          className="w-6 h-6 rounded cursor-pointer border border-slate-200 bg-transparent p-0"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                          title="Hapus kategori"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span>
                        Terpakai: <strong className="text-slate-900">{formatRupiah(cat.spent)}</strong> /{' '}
                        {formatRupiah(cat.budget)}
                      </span>
                      <span
                        className={`font-semibold ${
                          cat.remaining < 0 ? 'text-rose-600' : 'text-green-700'
                        }`}
                      >
                        Sisa: {formatRupiah(cat.remaining)}
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${cat.ratio}%`,
                          backgroundColor: cat.remaining < 0 ? '#dc2626' : cat.color || '#16a34a',
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        ) : (
          /* Riwayat Pengeluaran */
          <section className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {(roomData.expenses || []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                Belum ada catatan pengeluaran.
              </p>
            ) : (
              (roomData.expenses || []).map((exp) => {
                const cat = (roomData.categories || []).find((c) => c.id === exp.categoryId);
                return (
                  <div
                    key={exp.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat?.color || '#16a34a' }}
                        />
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {cat?.name || 'Kategori Dihapus'}
                        </p>
                        {exp.actor && (
                          <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                            {exp.actor}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {exp.note ? `${exp.note} · ` : ''}
                        {new Date(exp.createdAt).toLocaleString('id-ID')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-rose-600">
                        -{formatRupiah(exp.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                        title="Hapus catatan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}
      </main>
    </div>
  );
}
