export function analyze(csvText, floor = 80) {
  function parseCSV(text) {
    const s = String(text ?? '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    let i = 0;

    while (i < s.length) {
      const ch = s[i];

      if (inQuotes) {
        if (ch === '"') {
          if (s[i + 1] === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i++;
          continue;
        }
        field += ch;
        i++;
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
        i++;
        continue;
      }

      if (ch === ',') {
        row.push(field);
        field = '';
        i++;
        continue;
      }

      if (ch === '\r' || ch === '\n') {
        row.push(field);
        field = '';
        rows.push(row);
        row = [];
        if (ch === '\r' && s[i + 1] === '\n') i += 2;
        else i++;
        continue;
      }

      field += ch;
      i++;
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows
      .map(r => r.map(c => c.trim()))
      .filter(r => r.some(c => c !== ''));
  }

  const rows = parseCSV(csvText);
  const header = rows[0] || [];
  const subjects = header.slice(2).map(c => c.trim());
  const dataRows = rows.slice(1);

  const students = [];
  const anomalies = [];
  const remedial = {};
  const records = [];
  const seenNisn = new Set();
  const subjectHasValue = subjects.map(() => false);

  for (const subject of subjects) {
    remedial[subject] = [];
  }

  for (const row of dataRows) {
    const nama = row[0] ?? '';
    const nisn = row[1] ?? '';
    const grades = {};
    let total = 0;
    let marked = false;

    for (let j = 0; j < subjects.length; j++) {
      const subject = subjects[j];
      const cell = row[2 + j] ?? '';

      if (cell !== '') subjectHasValue[j] = true;

      let grade = null;

      if (cell === '') {
        grade = null;
        anomalies.push({
          type: 'kosong',
          nama,
          nisn,
          subject,
          detail: `Nilai ${subject} kosong`
        });
      } else {
        const num = Number(cell);
        grade = Number.isFinite(num) ? num : null;
      }

      grades[subject] = grade;

      if (grade === null) {
        total += 0;
        marked = true;
      } else {
        total += grade;
        if (grade < 0 || grade > 100) marked = true;
      }

      if (grade !== null && grade < floor && grade >= 0) {
        anomalies.push({
          type: 'di_bawah_minimum',
          nama,
          nisn,
          subject,
          detail: `Nilai ${grade} di bawah minimum ${floor}`
        });
      }

      if (grade !== null && (grade < 0 || grade > 100)) {
        anomalies.push({
          type: 'di_luar_rentang',
          nama,
          nisn,
          subject,
          detail: `Nilai ${grade} di luar rentang 0-100`
        });
      }

      if (grade === null || grade < floor) {
        remedial[subject].push({ nama, nisn, nilai: grade });
      }
    }

    const isDuplicate = seenNisn.has(nisn);
    if (isDuplicate) {
      anomalies.push({
        type: 'nisn_duplikat',
        nama,
        nisn,
        subject: 'nisn',
        detail: `NISN ${nisn} duplikat`
      });
    } else {
      seenNisn.add(nisn);
    }

    const student = { nama, nisn, grades, total };
    students.push(student);
    records.push({ student, duplicate: isDuplicate, marked });
  }

  if (dataRows.length > 0) {
    for (let j = 0; j < subjects.length; j++) {
      if (!subjectHasValue[j]) {
        anomalies.push({
          type: 'kolom_kosong',
          nama: null,
          nisn: null,
          subject: subjects[j],
          detail: `Kolom ${subjects[j]} kosong`
        });
      }
    }
  }

  const rankingRecords = records
    .filter(r => !r.duplicate)
    .sort((a, b) => {
      if (b.student.total !== a.student.total) {
        return b.student.total - a.student.total;
      }

      for (const subject of subjects) {
        const ga = a.student.grades[subject];
        const gb = b.student.grades[subject];
        const va = ga === null ? 0 : ga;
        const vb = gb === null ? 0 : gb;
        if (vb !== va) return vb - va;
      }

      return 0;
    });

  const ranking = rankingRecords.map((r, index) => ({
    rank: index + 1,
    nama: r.student.nama,
    nisn: r.student.nisn,
    total: r.student.total,
    marked: r.marked
  }));

  const jumlahRemedial = Object.values(remedial).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  return {
    subjects,
    students,
    anomalies,
    remedial,
    ranking,
    summary: {
      totalSiswa: dataRows.length,
      jumlahAnomali: anomalies.length,
      jumlahRemedial
    }
  };
}
