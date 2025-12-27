/**
 * Zakat Calculator - Frontend Application (Static GitHub Pages Version)
 * All calculations performed client-side - no backend required
 * 
 * Mathematical Model:
 * - B_n = K_n + E_n (Taxable Base)
 * - Z_n = B_n × τ (Zakat Due)
 * - K_{n+1} = B_n - Z_n (Carried Capital)
 * - Total_Debt = Σ Z_n
 */

// ============================================================================
// CALCULATION ENGINE (Replaces Python Backend)
// ============================================================================

const ZAKAT_RATE_LUNAR = 0.025;  // 2.5% for lunar year (354 days)
const ZAKAT_RATE_SOLAR = 0.025 * 365 / 354;  // ~2.577% adjusted for solar year

class ZakatCalculator {
	constructor(targetCapital, startYear, endYear, rateMode = 'LUNAR') {
		this.targetCapital = targetCapital;
		this.startYear = startYear;
		this.endYear = endYear;
		this.rateMode = rateMode.toUpperCase();
		this.tau = this.rateMode === 'SOLAR' ? ZAKAT_RATE_SOLAR : ZAKAT_RATE_LUNAR;
	}

	/**
	 * Calculate the monthly savings needed for AUTO period
	 * to match the target capital
	 */
	calculateResidualSavings(periods) {
		let fixedTotal = 0;
		let autoPeriod = null;

		for (const period of periods) {
			if (period.monthly_amount === 'AUTO') {
				autoPeriod = period;
			} else {
				const years = period.end - period.start + 1;
				const annual = period.monthly_amount * 12;
				fixedTotal += annual * years;
			}
		}

		if (!autoPeriod) {
			return 0;
		}

		const remaining = this.targetCapital - fixedTotal;
		const autoYears = autoPeriod.end - autoPeriod.start + 1;
		const autoMonths = autoYears * 12;

		if (autoMonths <= 0) {
			return 0;
		}

		return remaining / autoMonths;
	}

	/**
	 * Build the monthly savings schedule by year
	 */
	buildSavingsSchedule(periods, solvedMonthly = null) {
		const schedule = {};

		for (const period of periods) {
			const monthly = period.monthly_amount === 'AUTO' ? solvedMonthly : period.monthly_amount;
			for (let year = period.start; year <= period.end; year++) {
				if (this.startYear <= year && year <= this.endYear) {
					schedule[year] = monthly;
				}
			}
		}

		return schedule;
	}

	/**
	 * Run the complete simulation with the recurrence algorithm
	 */
	runSimulation(periods) {
		// Solve AUTO savings if necessary
		const hasAuto = periods.some(p => p.monthly_amount === 'AUTO');
		let solvedMonthly = null;

		if (hasAuto) {
			solvedMonthly = this.calculateResidualSavings(periods);
		}

		// Build schedule
		const schedule = this.buildSavingsSchedule(periods, solvedMonthly);

		// Initialize
		let K_n = 0;  // Initial capital (K_0 = 0)
		let totalDebt = 0;
		const yearlyRecords = [];

		// Recurrence loop
		for (let year = this.startYear; year <= this.endYear; year++) {
			// Monthly savings and annual flux
			const monthly = schedule[year] || 0;
			const E_n = monthly * 12;  // Annual flux

			// Taxable base
			const B_n = K_n + E_n;

			// Zakat due
			const Z_n = B_n * this.tau;

			// Carried capital for next year
			let K_next = B_n - Z_n;

			// Safety: avoid negative values
			K_next = Math.max(K_next, 0);

			// Record
			yearlyRecords.push({
				year: year,
				monthly_savings: this.round(monthly),
				annual_flux: this.round(E_n),
				capital_before: this.round(B_n),
				zakat_due: this.round(Z_n),
				net_balance: this.round(K_next)
			});

			// Cumulative debt
			totalDebt += Z_n;

			// Carry over capital
			K_n = K_next;
		}

		// Net remaining capital
		const netCapital = this.targetCapital - totalDebt;

		// Erosion ratio
		const erosionRatio = this.targetCapital > 0 ? (totalDebt / this.targetCapital * 100) : 0;

		// Chart data
		const chartData = {
			years: yearlyRecords.map(r => r.year),
			cumulative_gross: this.getCumulativeGross(yearlyRecords),
			cumulative_net: yearlyRecords.map(r => r.net_balance),
			cumulative_debt: this.getCumulativeDebt(yearlyRecords)
		};

		return {
			total_debt: this.round(totalDebt),
			net_capital: this.round(netCapital),
			erosion_ratio: this.round(erosionRatio),
			effective_rate: this.round(this.tau * 100, 3),
			rate_mode: this.rateMode,
			solved_monthly_amount: solvedMonthly ? this.round(solvedMonthly) : null,
			yearly_records: yearlyRecords,
			chart_data: chartData
		};
	}

	getCumulativeGross(records) {
		let cumul = 0;
		return records.map(r => {
			cumul += r.annual_flux;
			return this.round(cumul);
		});
	}

	getCumulativeDebt(records) {
		let cumul = 0;
		return records.map(r => {
			cumul += r.zakat_due;
			return this.round(cumul);
		});
	}

	round(value, decimals = 2) {
		const factor = Math.pow(10, decimals);
		return Math.round(value * factor) / factor;
	}
}

// ============================================================================
// STATE & CONSTANTS
// ============================================================================

const state = {
	periods: [],
	simulationResult: null,
	chart: null
};

const DEFAULT_PERIODS = [
	{ start: 2000, end: 2009, monthly_amount: 2000, isAuto: false },
	{ start: 2010, end: 2019, monthly_amount: 3500, isAuto: false },
	{ start: 2020, end: 2024, monthly_amount: 0, isAuto: true }
];

// ============================================================================
// DOM ELEMENTS
// ============================================================================

const elements = {
	form: document.getElementById('simulationForm'),
	targetCapital: document.getElementById('targetCapital'),
	startYear: document.getElementById('startYear'),
	endYear: document.getElementById('endYear'),
	periodsContainer: document.getElementById('periodsContainer'),
	addPeriodBtn: document.getElementById('addPeriodBtn'),
	simulateBtn: document.getElementById('simulateBtn'),
	exportBtn: document.getElementById('exportBtn'),
	copyToSheetsBtn: document.getElementById('copyToSheetsBtn'),
	openGoogleSheetsBtn: document.getElementById('openGoogleSheetsBtn'),
	copyToast: document.getElementById('copyToast'),
	loadingState: document.getElementById('loadingState'),
	emptyState: document.getElementById('emptyState'),
	resultsContainer: document.getElementById('resultsContainer'),
	solverInfo: document.getElementById('solverInfo'),
	solverAmount: document.getElementById('solverAmount'),
	kpiDebt: document.getElementById('kpiDebt'),
	kpiNet: document.getElementById('kpiNet'),
	kpiRatio: document.getElementById('kpiRatio'),
	kpiRate: document.getElementById('kpiRate'),
	kpiRateMode: document.getElementById('kpiRateMode'),
	chartCanvas: document.getElementById('evolutionChart'),
	tableBody: document.getElementById('tableBody'),
	tableFoot: document.getElementById('tableFoot'),
	periodTemplate: document.getElementById('periodTemplate')
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function formatCurrency(value, decimals = 2) {
	return new Intl.NumberFormat('fr-MA', {
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals
	}).format(value);
}

function formatPercent(value, decimals = 2) {
	return value.toFixed(decimals) + '%';
}

function showElement(el) {
	el.classList.remove('hidden');
}

function hideElement(el) {
	el.classList.add('hidden');
}

// ============================================================================
// PERIOD MANAGEMENT
// ============================================================================

function createPeriodCard(period, index) {
	const template = elements.periodTemplate.content.cloneNode(true);
	const card = template.querySelector('.period-card');

	card.dataset.periodIndex = index;
	card.querySelector('.period-idx').textContent = index + 1;

	const startInput = card.querySelector('.period-start');
	const endInput = card.querySelector('.period-end');
	const monthlyInput = card.querySelector('.period-monthly');
	const autoCheckbox = card.querySelector('.period-auto');
	const autoHint = card.querySelector('.period-auto-hint');
	const removeBtn = card.querySelector('.btn-remove-period');

	startInput.value = period.start;
	endInput.value = period.end;
	monthlyInput.value = period.isAuto ? '' : period.monthly_amount;
	autoCheckbox.checked = period.isAuto;

	if (period.isAuto) {
		monthlyInput.disabled = true;
		monthlyInput.placeholder = 'AUTO';
		showElement(autoHint);
	}

	// Event listeners
	autoCheckbox.addEventListener('change', () => {
		const isAuto = autoCheckbox.checked;
		monthlyInput.disabled = isAuto;
		monthlyInput.value = isAuto ? '' : '';
		monthlyInput.placeholder = isAuto ? 'AUTO' : 'Montant';
		if (isAuto) showElement(autoHint);
		else hideElement(autoHint);
	});

	removeBtn.addEventListener('click', () => removePeriod(index));

	return card;
}

function renderPeriods() {
	elements.periodsContainer.innerHTML = '';
	state.periods.forEach((period, index) => {
		const card = createPeriodCard(period, index);
		elements.periodsContainer.appendChild(card);
	});
}

function addPeriod() {
	const lastPeriod = state.periods[state.periods.length - 1];
	const newStart = lastPeriod ? lastPeriod.end + 1 : parseInt(elements.startYear.value);
	const newEnd = Math.min(newStart + 4, parseInt(elements.endYear.value));

	state.periods.push({
		start: newStart,
		end: newEnd,
		monthly_amount: 0,
		isAuto: false
	});

	renderPeriods();
}

function removePeriod(index) {
	if (state.periods.length > 1) {
		state.periods.splice(index, 1);
		renderPeriods();
	}
}

function collectPeriodsData() {
	const cards = elements.periodsContainer.querySelectorAll('.period-card');
	return Array.from(cards).map(card => {
		const isAuto = card.querySelector('.period-auto').checked;
		const monthlyValue = card.querySelector('.period-monthly').value;

		return {
			start: parseInt(card.querySelector('.period-start').value),
			end: parseInt(card.querySelector('.period-end').value),
			monthly_amount: isAuto ? 'AUTO' : parseFloat(monthlyValue) || 0
		};
	});
}

// ============================================================================
// SIMULATION (Client-Side Calculation)
// ============================================================================

function runSimulation() {
	const rateMode = document.querySelector('input[name="rate_mode"]:checked').value;

	const targetCapital = parseFloat(elements.targetCapital.value);
	const startYear = parseInt(elements.startYear.value);
	const endYear = parseInt(elements.endYear.value);
	const periods = collectPeriodsData();

	try {
		showElement(elements.loadingState);
		hideElement(elements.emptyState);
		hideElement(elements.resultsContainer);

		// Simulate slight delay for UX (shows loading animation)
		setTimeout(() => {
			try {
				// Create calculator and run simulation
				const calculator = new ZakatCalculator(targetCapital, startYear, endYear, rateMode);
				const result = calculator.runSimulation(periods);

				hideElement(elements.loadingState);

				state.simulationResult = result;
				displayResults(result);
				showElement(elements.resultsContainer);
				elements.exportBtn.disabled = false;
				elements.copyToSheetsBtn.disabled = false;
				elements.openGoogleSheetsBtn.disabled = false;

			} catch (error) {
				hideElement(elements.loadingState);
				showElement(elements.emptyState);
				alert('Erreur de calcul: ' + error.message);
			}
		}, 300);

	} catch (error) {
		hideElement(elements.loadingState);
		showElement(elements.emptyState);
		alert('Erreur: ' + error.message);
	}
}

// ============================================================================
// RESULTS DISPLAY
// ============================================================================

function displayResults(data) {
	// KPIs
	elements.kpiDebt.textContent = formatCurrency(data.total_debt) + ' DH';
	elements.kpiNet.textContent = formatCurrency(data.net_capital) + ' DH';
	elements.kpiRatio.textContent = formatPercent(data.erosion_ratio);
	elements.kpiRate.textContent = formatPercent(data.effective_rate, 3);
	elements.kpiRateMode.textContent = data.rate_mode === 'LUNAR' ? 'Année Lunaire' : 'Année Solaire';

	// Solver info
	if (data.solved_monthly_amount !== null) {
		elements.solverAmount.textContent = formatCurrency(data.solved_monthly_amount);
		showElement(elements.solverInfo);
	} else {
		hideElement(elements.solverInfo);
	}

	// Chart
	renderChart(data.chart_data);

	// Table
	renderTable(data.yearly_records, data.total_debt);
}

// ============================================================================
// CHART RENDERING
// ============================================================================

function renderChart(chartData) {
	if (state.chart) {
		state.chart.destroy();
	}

	const ctx = elements.chartCanvas.getContext('2d');

	state.chart = new Chart(ctx, {
		type: 'line',
		data: {
			labels: chartData.years,
			datasets: [
				{
					label: 'Cumul Brut (Compte Bancaire)',
					data: chartData.cumulative_gross,
					borderColor: '#6b7280',
					backgroundColor: 'rgba(107, 114, 128, 0.1)',
					borderWidth: 2,
					fill: true,
					tension: 0.3,
					pointRadius: 3,
					pointHoverRadius: 6
				},
				{
					label: 'Cumul Net (Après Zakat)',
					data: chartData.cumulative_net,
					borderColor: '#10b981',
					backgroundColor: 'rgba(16, 185, 129, 0.1)',
					borderWidth: 2,
					fill: true,
					tension: 0.3,
					pointRadius: 3,
					pointHoverRadius: 6
				},
				{
					label: 'Dette Zakat Cumulée',
					data: chartData.cumulative_debt,
					borderColor: '#ef4444',
					backgroundColor: 'rgba(239, 68, 68, 0.15)',
					borderWidth: 2,
					fill: true,
					tension: 0.3,
					pointRadius: 3,
					pointHoverRadius: 6
				}
			]
		},
		options: {
			responsive: true,
			maintainAspectRatio: false,
			interaction: {
				intersect: false,
				mode: 'index'
			},
			plugins: {
				legend: {
					display: false
				},
				tooltip: {
					backgroundColor: 'rgba(17, 24, 39, 0.95)',
					titleColor: '#f9fafb',
					bodyColor: '#9ca3af',
					borderColor: '#374151',
					borderWidth: 1,
					padding: 12,
					displayColors: true,
					callbacks: {
						label: function (context) {
							return context.dataset.label + ': ' + formatCurrency(context.raw) + ' DH';
						}
					}
				}
			},
			scales: {
				x: {
					grid: {
						color: 'rgba(55, 65, 81, 0.5)',
						drawBorder: false
					},
					ticks: {
						color: '#9ca3af',
						font: { size: 11 }
					}
				},
				y: {
					grid: {
						color: 'rgba(55, 65, 81, 0.5)',
						drawBorder: false
					},
					ticks: {
						color: '#9ca3af',
						font: { size: 11 },
						callback: function (value) {
							return formatCurrency(value / 1000, 0) + 'K';
						}
					}
				}
			}
		}
	});
}

// ============================================================================
// TABLE RENDERING
// ============================================================================

function renderTable(records, totalDebt) {
	elements.tableBody.innerHTML = '';

	let totalFlux = 0;
	let totalZakat = 0;

	records.forEach(record => {
		totalFlux += record.annual_flux;
		totalZakat += record.zakat_due;

		const row = document.createElement('tr');
		row.innerHTML = `
            <td><strong>${record.year}</strong></td>
            <td>${formatCurrency(record.monthly_savings)} DH</td>
            <td>${formatCurrency(record.annual_flux)} DH</td>
            <td>${formatCurrency(record.capital_before)} DH</td>
            <td class="zakat-cell">${formatCurrency(record.zakat_due)} DH</td>
            <td>${formatCurrency(record.net_balance)} DH</td>
        `;
		elements.tableBody.appendChild(row);
	});

	elements.tableFoot.innerHTML = `
        <tr>
            <td><strong>TOTAL</strong></td>
            <td>-</td>
            <td>${formatCurrency(totalFlux)} DH</td>
            <td>-</td>
            <td class="zakat-cell">${formatCurrency(totalZakat)} DH</td>
            <td>-</td>
        </tr>
    `;
}

// ============================================================================
// EXPORT FUNCTIONALITY
// ============================================================================

function exportResults() {
	if (!state.simulationResult) return;

	const data = state.simulationResult;
	let csv = 'Année,Épargne Mensuelle,Flux Annuel,Capital Avant Zakat,Zakat Due,Solde Net Reporté\n';

	data.yearly_records.forEach(r => {
		csv += `${r.year},${r.monthly_savings},${r.annual_flux},${r.capital_before},${r.zakat_due},${r.net_balance}\n`;
	});

	csv += `\nDette Totale,${data.total_debt}\n`;
	csv += `Capital Net,${data.net_capital}\n`;
	csv += `Ratio d'Effritement,${data.erosion_ratio}%\n`;

	const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
	const link = document.createElement('a');
	link.href = URL.createObjectURL(blob);
	link.download = `zakat_simulation_${new Date().toISOString().split('T')[0]}.csv`;
	link.click();
}

// ============================================================================
// GOOGLE SHEETS EXPORT
// ============================================================================

/**
 * Generate data in TSV format for Google Sheets
 */
function generateTSVData() {
	if (!state.simulationResult) return '';

	const data = state.simulationResult;
	const lines = [];

	// Headers
	lines.push(['Année', 'Épargne Mensuelle (DH)', 'Flux Annuel (DH)', 'Capital Avant Zakat (DH)', 'Zakat Due (DH)', 'Solde Net Reporté (DH)'].join('\t'));

	// Data
	data.yearly_records.forEach(r => {
		lines.push([r.year, r.monthly_savings, r.annual_flux, r.capital_before, r.zakat_due, r.net_balance].join('\t'));
	});

	// Empty line + Summary
	lines.push('');
	lines.push(['RÉSUMÉ', '', '', '', '', ''].join('\t'));
	lines.push(['Dette Zakat Totale', data.total_debt, '', '', '', ''].join('\t'));
	lines.push(['Capital Net Restant', data.net_capital, '', '', '', ''].join('\t'));
	lines.push(['Ratio d\'Effritement (%)', data.erosion_ratio, '', '', '', ''].join('\t'));
	lines.push(['Taux Effectif (%)', data.effective_rate, '', '', '', ''].join('\t'));
	lines.push(['Mode', data.rate_mode === 'LUNAR' ? 'Lunaire (354j)' : 'Solaire (365j)', '', '', '', ''].join('\t'));

	return lines.join('\n');
}

/**
 * Copy TSV data to clipboard
 */
async function copyToGoogleSheets() {
	const tsvData = generateTSVData();
	if (!tsvData) return;

	try {
		await navigator.clipboard.writeText(tsvData);

		// Show toast
		showElement(elements.copyToast);
		setTimeout(() => hideElement(elements.copyToast), 3000);
	} catch (err) {
		// Fallback for older browsers
		const textArea = document.createElement('textarea');
		textArea.value = tsvData;
		textArea.style.position = 'fixed';
		textArea.style.opacity = '0';
		document.body.appendChild(textArea);
		textArea.select();
		document.execCommand('copy');
		document.body.removeChild(textArea);

		showElement(elements.copyToast);
		setTimeout(() => hideElement(elements.copyToast), 3000);
	}
}

/**
 * Open a new Google Sheet with pre-filled data
 */
async function openGoogleSheets() {
	// First copy the data
	await copyToGoogleSheets();

	// Open Google Sheets in a new tab
	const sheetsUrl = 'https://sheets.new';
	const newWindow = window.open(sheetsUrl, '_blank');

	// Show instructions
	if (newWindow) {
		alert('📋 Données copiées !\n\n1. Google Sheets va s\'ouvrir\n2. Cliquez sur la cellule A1\n3. Collez avec Ctrl+V (ou Cmd+V sur Mac)\n\nLes données seront automatiquement formatées en colonnes.');
	} else {
		alert('❌ Le popup a été bloqué.\n\nVeuillez autoriser les popups pour ce site, ou:\n1. Ouvrez sheets.google.com/create manuellement\n2. Collez les données avec Ctrl+V');
	}
}

// ============================================================================
// INITIALIZATION
// ============================================================================

function init() {
	// Initialize periods with defaults
	state.periods = [...DEFAULT_PERIODS];
	renderPeriods();

	// Event listeners
	elements.form.addEventListener('submit', (e) => {
		e.preventDefault();
		runSimulation();
	});

	elements.addPeriodBtn.addEventListener('click', addPeriod);
	elements.exportBtn.addEventListener('click', exportResults);
	elements.copyToSheetsBtn.addEventListener('click', copyToGoogleSheets);
	elements.openGoogleSheetsBtn.addEventListener('click', openGoogleSheets);
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
