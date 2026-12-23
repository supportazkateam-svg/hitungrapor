window.KR_CONFIG = {
  APP_VERSION: '2.2.1',
  STORAGE_KEY: 'kalkulator_rapor_pro_multipage_v2',

  LEVEL_LABELS: {
    SD: 'SD / MI',
    SMP: 'SMP / MTs',
    SMA: 'SMA / MA'
  },

  LEVEL_META: {
    SD: {
      program: 'SPMB',
      badge: 'SPMB Ready',
      targetLabel: 'Target SMP Favorit',
      targetPlaceholder: 'Contoh: SMPN 1 Kota',
      defaultTarget: '',
      heroFallback: 'SMP Favorit',
      weightLabel: 'Bobot (SPMB)',
      formulaText: 'berguna untuk memprioritaskan mapel pendukung seleksi SPMB SMP',
      semRangeText: 'Kelas 4 Semester 1 – Kelas 6 Semester 1',
      semShortLabels: ['Kls 4·S1', 'Kls 4·S2', 'Kls 5·S1', 'Kls 5·S2', 'Kls 6·S1']
    },
    SMP: {
      program: 'SPMB',
      badge: 'SPMB Ready',
      targetLabel: 'Target SMA Favorit',
      targetPlaceholder: 'Contoh: SMAN 1 Kota',
      defaultTarget: '',
      heroFallback: 'SMA Favorit',
      weightLabel: 'Bobot (SPMB)',
      formulaText: 'berguna untuk memprioritaskan mapel pendukung seleksi SPMB SMA',
      semRangeText: 'Kelas 7 Semester 1 – Kelas 9 Semester 1',
      semShortLabels: ['Kls 7·S1', 'Kls 7·S2', 'Kls 8·S1', 'Kls 8·S2', 'Kls 9·S1']
    },
    SMA: {
      program: 'SNBP',
      badge: 'SNBP Ready',
      targetLabel: 'Target PTN / Prodi Favorit',
      targetPlaceholder: 'Contoh: Teknik Informatika — ITB',
      defaultTarget: '',
      heroFallback: 'PTN / Prodi Favorit',
      weightLabel: 'Bobot (SNBP)',
      formulaText: 'berguna untuk memprioritaskan mapel pendukung jurusan SNBP',
      semRangeText: 'Kelas 10 Semester 1 – Kelas 12 Semester 1',
      semShortLabels: ['Kls 10·S1', 'Kls 10·S2', 'Kls 11·S1', 'Kls 11·S2', 'Kls 12·S1']
    }
  },

  CATEGORY_STYLES: {
    'Wajib': 'bg-cyan-50 text-[#0A7E8E] border-cyan-200',
    'Peminatan': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Pilihan': 'bg-amber-50 text-amber-800 border-amber-200',
    'Muatan Lokal': 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },

  OFFICIAL_SUBJECTS: {
    SD: [
      { name: 'Pendidikan Agama dan Budi Pekerti', category: 'Wajib', note: 'Kelas 1–6', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Pendidikan Pancasila', category: 'Wajib', note: 'Kelas 1–6', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Indonesia', category: 'Wajib', note: 'Kelas 1–6', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Matematika', category: 'Wajib', note: 'Kelas 1–6', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)', category: 'Wajib', note: 'Mulai Kelas 3', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', category: 'Wajib', note: 'Kelas 1–6', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Seni dan Budaya (Musik/Rupa/Teater/Tari)', category: 'Wajib', note: 'Kelas 1–6', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Inggris', category: 'Wajib', note: 'Wajib bertahap mulai Kelas 3', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Muatan Lokal', category: 'Muatan Lokal', note: 'Kelas 1–6', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Koding dan Kecerdasan Artifisial', category: 'Pilihan', note: 'Mulai Kelas 5', weight: 1.0, disabledSemesters: [0, 1], scores: [null, null, null, null, null] },
      { name: 'Bahasa Inggris (Kelas Awal / Kesiapan Sekolah)', category: 'Pilihan', note: 'Opsional kelas awal', weight: 1.0, scores: [null, null, null, null, null] }
    ],
    SMP: [
      { name: 'Pendidikan Agama dan Budi Pekerti', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Pendidikan Pancasila', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Indonesia', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Matematika', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Ilmu Pengetahuan Alam (IPA)', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Ilmu Pengetahuan Sosial (IPS)', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Inggris', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Informatika', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Seni, Budaya, dan Prakarya (Musik/Rupa/Teater/Tari/Prakarya)', category: 'Wajib', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Muatan Lokal', category: 'Muatan Lokal', note: 'Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Koding dan Kecerdasan Artifisial', category: 'Pilihan', note: 'Pilihan Kelas 7–9', weight: 1.0, scores: [null, null, null, null, null] }
    ],
    SMA: [
      { name: 'Pendidikan Agama dan Budi Pekerti', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Pendidikan Pancasila', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Indonesia', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Matematika', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Inggris', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Sejarah', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Seni dan Budaya (Musik/Rupa/Teater/Tari)', category: 'Wajib', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Muatan Lokal', category: 'Muatan Lokal', note: 'Kelas 10–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Ilmu Pengetahuan Alam (IPA: Fisika, Kimia, Biologi)', category: 'Wajib', note: 'Khusus Kelas 10', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Ilmu Pengetahuan Sosial (IPS: Sosiologi, Ekonomi, Sejarah, Geografi)', category: 'Wajib', note: 'Khusus Kelas 10', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Informatika (Kelas 10)', category: 'Wajib', note: 'Khusus Kelas 10', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Biologi', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Fisika', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Kimia', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Informatika', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Matematika Tingkat Lanjut', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Sosiologi', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Ekonomi', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Geografi', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Antropologi', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Indonesia Tingkat Lanjut', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Inggris Tingkat Lanjut', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Bahasa Asing Lainnya (Jepang/Jerman/Prancis/Arab/Mandarin/Korea)', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Prakarya dan Kewirausahaan', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] },
      { name: 'Koding dan Kecerdasan Artifisial', category: 'Pilihan', note: 'Kelas 11–12', weight: 1.0, scores: [null, null, null, null, null] }
    ]
  }
};
