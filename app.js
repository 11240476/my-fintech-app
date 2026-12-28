// 輸入欄位允許的數值範圍
const MAX_PRINCIPAL = 1000000000;
const MIN_ANNUAL_RATE = 0;
const MAX_ANNUAL_RATE = 100;
const MIN_YEARS = 1;
const MAX_YEARS = 50;

// 取得表單與欄位元素
const calculatorForm = document.getElementById("calculator-form");
const principalInput = document.getElementById("principal");
const annualRateInput = document.getElementById("annual-rate");
const yearsInput = document.getElementById("years");
const errorMessageEl = document.getElementById("error-message");

// 取得結果摘要與年度表格元素
const resetBtn = document.getElementById("reset-btn");
const finalAmountEl = document.getElementById("final-amount");
const totalPrincipalEl = document.getElementById("total-principal");
const totalProfitEl = document.getElementById("total-profit");
const yearlyTableBody = document.getElementById("yearly-table-body");

const inputFields = [principalInput, annualRateInput, yearsInput];

const EMPTY_RESULT_PLACEHOLDER = "—";
const EMPTY_TABLE_MESSAGE = "尚無試算結果，請輸入資料後點擊「開始計算」。";

// 金額千分位格式化工具（四捨五入至整數）
const numberFormatter = new Intl.NumberFormat("zh-Hant-TW", {
  maximumFractionDigits: 0,
});

/**
 * 將金額四捨五入為整數，加上千分位逗號與「元」單位
 * @param {number} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  return `${numberFormatter.format(Math.round(amount))} 元`;
}

/**
 * 依「每年複利一次」規則計算期末總金額、總獲利與逐年變化
 * @param {number} principal
 * @param {number} annualRate
 * @param {number} years
 * @returns {{ finalAmount: number, totalPrincipal: number, totalProfit: number, yearlyRows: Array<{ year: number, endAmount: number, cumulativeProfit: number }> }}
 */
function calculateCompoundInterest(principal, annualRate, years) {
  const growthFactor = 1 + annualRate / 100;
  const yearlyRows = [];

  for (let year = 1; year <= years; year += 1) {
    const endAmount = Math.round(principal * Math.pow(growthFactor, year));
    const cumulativeProfit = endAmount - principal;

    yearlyRows.push({
      year,
      endAmount,
      cumulativeProfit,
    });
  }

  const finalRow = yearlyRows[yearlyRows.length - 1];

  return {
    finalAmount: finalRow.endAmount,
    totalPrincipal: principal,
    totalProfit: finalRow.cumulativeProfit,
    yearlyRows,
  };
}

/**
 * 將試算結果渲染至摘要卡片與每年資產變化表
 * @param {{ finalAmount: number, totalPrincipal: number, totalProfit: number, yearlyRows: Array<{ year: number, endAmount: number, cumulativeProfit: number }> }} result
 */
function renderResults(result) {
  finalAmountEl.textContent = formatCurrency(result.finalAmount);
  totalPrincipalEl.textContent = formatCurrency(result.totalPrincipal);
  totalProfitEl.textContent = formatCurrency(result.totalProfit);

  const fragment = document.createDocumentFragment();

  result.yearlyRows.forEach((row) => {
    const tr = document.createElement("tr");

    const yearCell = document.createElement("td");
    yearCell.textContent = `第 ${row.year} 年`;

    const endAmountCell = document.createElement("td");
    endAmountCell.className = "col-number";
    endAmountCell.textContent = formatCurrency(row.endAmount);

    const profitCell = document.createElement("td");
    profitCell.className = "col-number";
    profitCell.textContent = formatCurrency(row.cumulativeProfit);

    tr.appendChild(yearCell);
    tr.appendChild(endAmountCell);
    tr.appendChild(profitCell);
    fragment.appendChild(tr);
  });

  yearlyTableBody.innerHTML = "";
  yearlyTableBody.appendChild(fragment);
}

/**
 * 清空試算結果摘要與年度表格，恢復初始空白狀態
 */
function clearResults() {
  finalAmountEl.textContent = EMPTY_RESULT_PLACEHOLDER;
  totalPrincipalEl.textContent = EMPTY_RESULT_PLACEHOLDER;
  totalProfitEl.textContent = EMPTY_RESULT_PLACEHOLDER;

  const emptyRow = document.createElement("tr");
  emptyRow.className = "empty-row";

  const emptyCell = document.createElement("td");
  emptyCell.colSpan = 3;
  emptyCell.textContent = EMPTY_TABLE_MESSAGE;

  emptyRow.appendChild(emptyCell);
  yearlyTableBody.innerHTML = "";
  yearlyTableBody.appendChild(emptyRow);
}

/**
 * 清除錯誤訊息與欄位錯誤樣式
 */
function clearErrors() {
  errorMessageEl.textContent = "";

  inputFields.forEach((input) => {
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
  });
}

/**
 * 在畫面上顯示錯誤訊息並標示不合法的欄位
 * @param {Array<{ input: HTMLInputElement, message: string }>} errors
 */
function showErrors(errors) {
  errorMessageEl.textContent = "";

  errors.forEach((error) => {
    error.input.classList.add("is-invalid");
    error.input.setAttribute("aria-invalid", "true");

    const line = document.createElement("div");
    line.textContent = error.message;
    errorMessageEl.appendChild(line);
  });

  // 將焦點移至第一個錯誤欄位，方便使用者修正
  if (errors.length > 0) {
    errors[0].input.focus();
  }
}

/**
 * 驗證初始本金（1 至 1,000,000,000 的整數）
 * @returns {{ value: number | null, error: string | null }}
 */
function validatePrincipal() {
  const raw = principalInput.value.trim();

  if (principalInput.validity.badInput) {
    return { value: null, error: "初始本金必須為有效的數字。" };
  }

  if (raw === "") {
    return { value: null, error: "請輸入初始本金。" };
  }

  const value = Number(raw);

  if (!Number.isFinite(value)) {
    return { value: null, error: "初始本金必須為有效的數字。" };
  }

  if (value <= 0) {
    return { value: null, error: "初始本金必須大於 0（請輸入 1 至 1,000,000,000 的整數）。" };
  }

  if (!Number.isInteger(value)) {
    return { value: null, error: "初始本金必須為整數，不可包含小數。" };
  }

  if (value > MAX_PRINCIPAL) {
    return { value: null, error: "初始本金不可超過 1,000,000,000 元（10 億）。" };
  }

  return { value, error: null };
}

/**
 * 驗證預期年利率（0 至 100，允許小數）
 * @returns {{ value: number | null, error: string | null }}
 */
function validateAnnualRate() {
  const raw = annualRateInput.value.trim();

  if (annualRateInput.validity.badInput) {
    return { value: null, error: "預期年利率必須為有效的數字。" };
  }

  if (raw === "") {
    return { value: null, error: "請輸入預期年利率。" };
  }

  const value = Number(raw);

  if (!Number.isFinite(value)) {
    return { value: null, error: "預期年利率必須為有效的數字。" };
  }

  if (value < MIN_ANNUAL_RATE) {
    return { value: null, error: "預期年利率不可小於 0%（請輸入 0 至 100）。" };
  }

  if (value > MAX_ANNUAL_RATE) {
    return { value: null, error: "預期年利率不可超過 100%。" };
  }

  return { value, error: null };
}

/**
 * 驗證投資年限（1 至 50 的整數）
 * @returns {{ value: number | null, error: string | null }}
 */
function validateYears() {
  const raw = yearsInput.value.trim();

  if (yearsInput.validity.badInput) {
    return { value: null, error: "投資年限必須為有效的數字。" };
  }

  if (raw === "") {
    return { value: null, error: "請輸入投資年限。" };
  }

  const value = Number(raw);

  if (!Number.isFinite(value)) {
    return { value: null, error: "投資年限必須為有效的數字。" };
  }

  if (!Number.isInteger(value)) {
    return { value: null, error: "投資年限必須為整數（請輸入 1 至 50 之間的整數）。" };
  }

  if (value < MIN_YEARS || value > MAX_YEARS) {
    return { value: null, error: "投資年限必須為 1 至 50 之間的整數。" };
  }

  return { value, error: null };
}

/**
 * 驗證所有表單欄位並回傳結果
 * @returns {{ isValid: boolean, errors: Array<{ input: HTMLInputElement, message: string }>, values: { principal: number, annualRate: number, years: number } | null }}
 */
function validateInputs() {
  const errors = [];

  const principalResult = validatePrincipal();
  if (principalResult.error) {
    errors.push({ input: principalInput, message: principalResult.error });
  }

  const annualRateResult = validateAnnualRate();
  if (annualRateResult.error) {
    errors.push({ input: annualRateInput, message: annualRateResult.error });
  }

  const yearsResult = validateYears();
  if (yearsResult.error) {
    errors.push({ input: yearsInput, message: yearsResult.error });
  }

  if (errors.length > 0) {
    return { isValid: false, errors, values: null };
  }

  return {
    isValid: true,
    errors: [],
    values: {
      principal: principalResult.value,
      annualRate: annualRateResult.value,
      years: yearsResult.value,
    },
  };
}

/**
 * 處理表單送出（開始計算）
 * @param {SubmitEvent} event
 */
function handleFormSubmit(event) {
  event.preventDefault();
  clearErrors();

  const validation = validateInputs();

  if (!validation.isValid) {
    // 驗證失敗時清空舊結果，避免誤認上一次的試算數字
    clearResults();
    showErrors(validation.errors);
    return;
  }

  const { principal, annualRate, years } = validation.values;
  const result = calculateCompoundInterest(principal, annualRate, years);
  renderResults(result);
}

/**
 * 處理「清除重設」按鈕點擊：清空所有輸入、錯誤訊息與試算結果
 */
function handleReset() {
  calculatorForm.reset();
  clearErrors();
  clearResults();
  principalInput.focus();
}

// 綁定事件監聽
calculatorForm.addEventListener("submit", handleFormSubmit);
resetBtn.addEventListener("click", handleReset);

// 使用者重新輸入時，即時移除該欄位的錯誤紅框提示
inputFields.forEach((input) => {
  input.addEventListener("input", () => {
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
  });
});
