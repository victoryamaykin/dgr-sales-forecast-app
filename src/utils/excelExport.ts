import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { MonthAllocation, PlanningSession, Store } from '../types';
import { buildDOWComparison, generateDailyRecords, MONTH_NAMES } from './dowEngine';

export async function exportPlanningWorkbookToExcel(
  session: PlanningSession,
  stores: Store[],
  monthlyAllocations: MonthAllocation[],
  selectedStore: Store | null
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Databricks Unity Catalog Planning Portal';
  workbook.lastModifiedBy = session.author;
  workbook.created = new Date();
  workbook.modified = new Date();

  // Color Palette
  const navyHeaderBg = '0F172A';
  const slateRow2Bg = 'E2E8F0';
  const zebraBg = 'F8FAFC';

  // -------------------------------------------------------------
  // SHEET 1: Executive Summary
  // -------------------------------------------------------------
  const summarySheet = workbook.addWorksheet('Exec_Summary', {
    views: [{ showGridLines: true }],
  });

  summarySheet.columns = [
    { header: '', key: 'metric', width: 34 },
    { header: '', key: 'value', width: 28 },
    { header: '', key: 'notes', width: 40 },
  ];

  // Title
  summarySheet.mergeCells('A1:C1');
  const titleCell = summarySheet.getCell('A1');
  titleCell.value = `Fiscal Year ${session.year} Sales Plan Commitment`;
  titleCell.font = { name: 'Segoe UI', size: 16, bold: true, color: { argb: '0F172A' } };
  summarySheet.getRow(1).height = 32;

  // Metadata block
  const metaRows = [
    ['Session Name', session.name, ''],
    ['Author / Submitter', session.author, 'Authenticated via Azure AD SSO / Databricks Apps'],
    ['Databricks Forecast Run', session.forecastRunTimestamp, 'Unity Catalog Serverless SQL Warehouse'],
    ['Export Timestamp', new Date().toISOString(), 'Deterministic generated workbook'],
    ['Scope', selectedStore ? `Single Store: ${selectedStore.name} (${selectedStore.id})` : `All ${stores.length} Network Stores Consolidated (Excl. $0 Stores)`, ''],
    ['DOW Weight Profile', session.dowPreset.toUpperCase(), 'Customized by COO'],
    ['Configured Peak Days', (session.peakDays || ['Saturday', 'Tuesday']).join(', '), 'Designated high-volume store trading days'],
    ['Total Committed Plan', session.totalPlannedSales, 'Financial baseline commitment'],
  ];

  summarySheet.getRow(3).values = ['Planning Parameter', 'Value / Setting', 'Audit Notes'];
  summarySheet.getRow(3).font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFF' } };
  summarySheet.getRow(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyHeaderBg } };
  summarySheet.getRow(3).height = 24;

  metaRows.forEach((row, idx) => {
    const rowNum = idx + 4;
    const r = summarySheet.getRow(rowNum);
    r.values = row;
    r.font = { name: 'Segoe UI', size: 10 };
    if (row[0] === 'Total Committed Plan') {
      r.getCell(2).numFmt = '$#,##0';
      r.font = { name: 'Segoe UI', size: 11, bold: true };
    }
  });

  // Monthly summary table on Sheet 1
  const startMonthRow = 13;
  summarySheet.getCell(`A${startMonthRow}`).value = 'Monthly Breakdown Overview';
  summarySheet.getCell(`A${startMonthRow}`).font = { name: 'Segoe UI', size: 12, bold: true };

  summarySheet.getRow(startMonthRow + 1).values = ['Month', 'DOW % of Annual', 'Planned Sales ($)', 'Days in Month'];
  summarySheet.getRow(startMonthRow + 1).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFF' } };
  summarySheet.getRow(startMonthRow + 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyHeaderBg } };

  monthlyAllocations.forEach((m, idx) => {
    const r = summarySheet.getRow(startMonthRow + 2 + idx);
    r.values = [m.monthName, m.pctOfAnnual / 100, m.plannedSales, m.daysInMonth];
    r.getCell(2).numFmt = '0.00%';
    r.getCell(3).numFmt = '$#,##0';
    r.font = { name: 'Segoe UI', size: 10 };
  });

  // -------------------------------------------------------------
  // SHEET 2: Monthly Store Commitment Matrix
  // -------------------------------------------------------------
  const monthlySheet = workbook.addWorksheet('Monthly_Commitment', {
    views: [{ showGridLines: true, state: 'frozen', ySplit: 2 }],
  });

  const monthHeaderCols = ['Store ID', 'Store Name', 'Region', ...MONTH_NAMES, 'Full Year Total'];
  monthlySheet.getRow(1).values = monthHeaderCols;
  monthlySheet.getRow(1).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFF' } };
  monthlySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyHeaderBg } };
  monthlySheet.getRow(1).height = 24;

  // Set widths
  monthlySheet.getColumn(1).width = 14;
  monthlySheet.getColumn(2).width = 28;
  monthlySheet.getColumn(3).width = 14;
  for (let c = 4; c <= 15; c++) {
    monthlySheet.getColumn(c).width = 14;
  }
  monthlySheet.getColumn(16).width = 18;

  // ROW 2: Monthly % of Annual Total (like Excel row 2: 8.48%, 7.80%, etc.)
  const row2Values = [
    'CALENDAR',
    'DOW % of Annual',
    'WEIGHTS',
    ...monthlyAllocations.map(m => m.pctOfAnnual / 100),
    1.0, // 100%
  ];
  const row2 = monthlySheet.getRow(2);
  row2.values = row2Values;
  row2.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: '0F172A' } };
  row2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: slateRow2Bg } };
  row2.height = 20;

  for (let c = 4; c <= 16; c++) {
    row2.getCell(c).numFmt = '0.00%';
  }

  // Data rows
  const targetStores = selectedStore ? [selectedStore] : stores;
  targetStores.forEach((st, idx) => {
    const rowNum = idx + 3;
    const r = monthlySheet.getRow(rowNum);
    const storeTargetAnnual = session.storeOverrides[st.id] ?? (st.baseAnnualSales / stores.reduce((a, b) => a + b.baseAnnualSales, 0)) * session.totalPlannedSales;

    const monthlyValues = monthlyAllocations.map(m => {
      return Math.round(storeTargetAnnual * (m.plannedSales / session.totalPlannedSales));
    });

    r.values = [
      st.id,
      st.name,
      st.region,
      ...monthlyValues,
      { formula: `SUM(D${rowNum}:O${rowNum})` },
    ];

    r.font = { name: 'Segoe UI', size: 10 };
    if (idx % 2 === 1) {
      r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
    }

    for (let c = 4; c <= 16; c++) {
      r.getCell(c).numFmt = '$#,##0';
    }
  });

  // -------------------------------------------------------------
  // SHEET 3: Daily Disaggregated Detail
  // -------------------------------------------------------------
  const dailySheet = workbook.addWorksheet('Daily_Disaggregated_Plan', {
    views: [{ showGridLines: true, state: 'frozen', ySplit: 1 }],
  });

  const dailyHeaders = [
    'Store ID', 'Store Name', 'Date', 'Month', 'Day of Week',
    'Raw DOW Weight', 'DOW % of Month', 'Base Forecast ($)', 'Final Planned Sales ($)'
  ];
  dailySheet.getRow(1).values = dailyHeaders;
  dailySheet.getRow(1).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFF' } };
  dailySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyHeaderBg } };
  dailySheet.getRow(1).height = 24;

  dailySheet.getColumn(1).width = 14;
  dailySheet.getColumn(2).width = 24;
  dailySheet.getColumn(3).width = 14;
  dailySheet.getColumn(4).width = 10;
  dailySheet.getColumn(5).width = 14;
  dailySheet.getColumn(6).width = 16;
  dailySheet.getColumn(7).width = 18;
  dailySheet.getColumn(8).width = 18;
  dailySheet.getColumn(9).width = 22;

  // Generate daily records (for all or selected store)
  const dailyRecords = generateDailyRecords(
    session.year,
    session.dowWeights,
    targetStores,
    monthlyAllocations,
    session.storeOverrides
  );

  dailyRecords.forEach((rec, idx) => {
    const rowNum = idx + 2;
    const r = dailySheet.getRow(rowNum);
    r.values = [
      rec.storeId,
      rec.storeName,
      rec.dateStr,
      rec.monthName,
      rec.dayOfWeek,
      rec.rawDOWWeight,
      rec.recommendedPctOfMonth,
      rec.baseForecastSales,
      rec.plannedDailySales,
    ];

    r.font = { name: 'Segoe UI', size: 9 };
    r.getCell(6).numFmt = '0.000';
    r.getCell(7).numFmt = '0.0000%';
    r.getCell(8).numFmt = '$#,##0.00';
    r.getCell(9).numFmt = '$#,##0.00';

    if (idx % 2 === 1) {
      r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
    }
  });

  dailySheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: dailyRecords.length + 1, column: dailyHeaders.length },
  };

  // -------------------------------------------------------------
  // SHEET 4: DOW Weights Audit Comparison
  // -------------------------------------------------------------
  const auditSheet = workbook.addWorksheet('DOW_Weights_Audit', {
    views: [{ showGridLines: true }],
  });

  auditSheet.columns = [
    { header: 'Day of Week', key: 'day', width: 18 },
    { header: 'Auto ETS Forecast %', key: 'autoETS', width: 22 },
    { header: 'Databricks ML Actual %', key: 'actual', width: 24 },
    { header: 'COO Adjusted Plan %', key: 'coo', width: 22 },
    { header: 'Diff vs Auto ETS', key: 'diffAutoETS', width: 20 },
    { header: 'Diff vs Actuals', key: 'diffActual', width: 18 },
  ];

  auditSheet.getRow(1).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFF' } };
  auditSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: navyHeaderBg } };
  auditSheet.getRow(1).height = 24;

  const comparisonRows = buildDOWComparison(session.dowWeights);
  comparisonRows.forEach((c, idx) => {
    const r = auditSheet.getRow(idx + 2);
    r.values = [
      c.day,
      c.autoETSRelativePct / 100,
      c.actualRelativePct / 100,
      c.cooAdjustedPct / 100,
      c.diffFromAutoETS / 100,
      c.diffFromActual / 100,
    ];
    r.font = { name: 'Segoe UI', size: 10 };
    r.getCell(2).numFmt = '0.00%';
    r.getCell(3).numFmt = '0.00%';
    r.getCell(4).numFmt = '0.00%';
    r.getCell(5).numFmt = '+0.00%;-0.00%';
    r.getCell(6).numFmt = '+0.00%;-0.00%';
  });

  // Write binary stream and trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const sanitizedName = session.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${sanitizedName}_FY${session.year}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  saveAs(blob, filename);
}
