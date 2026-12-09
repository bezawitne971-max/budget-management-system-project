
// Get HTML elements by their IDs:
const $ = id => document.getElementById(id);

// Load saved data:
// Load transactions from browser storage:
function loadTransactions() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("transactions") || "[]"
    );
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

// Load saved monthly budget:
function loadBudget() {
  const saved = Number(
    localStorage.getItem("budget") || 0
  );
  return Number.isFinite(saved) && saved > 0
    ? saved
    : 0;
}
let transactions = loadTransactions();
let budget = loadBudget();

// Date functions:
// Get today's date in local time:
function today() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");
  const day = String(
    date.getDate()
  ).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Get the current year and month:
function currentMonth() {
  return today().slice(0, 7);
}

// Check whether a transaction belongs:
// to the current month:
function isCurrentMonth(item) {
  return item.date &&
    item.date.slice(0, 7) === currentMonth();
}

// Format money:
function money(amount) {
  return "ETB " + Number(amount).toFixed(2);
}

// saved data :
function saveData() {
  localStorage.setItem(
    "transactions",
    JSON.stringify(transactions)
  );

  localStorage.setItem(
    "budget",
    String(budget)
  );
}

// Calculate totals:
function totals() {
  let income = 0;
  let expenses = 0;
  transactions.forEach(item => {
    const amount = Number(item.amount) || 0;
    if (item.type === "income") {
      income += amount;
    } else if (item.type === "expense") {
      expenses += amount;
    }
  });
  return {
    income,
    expenses,
    balance: income - expenses
  };
}

// Calculate expenses for this month:
function monthlyExpenses() {
  return transactions
    .filter(item =>
      item.type === "expense" &&
      isCurrentMonth(item)
    )
    .reduce(
      (sum, item) => sum + Number(item.amount),
      0
    );
}

// Update summary cards:
function updateSummary() {
  const data = totals();
  $("balance").textContent =
    money(data.balance);
  $("income").textContent =
    money(data.income);
  $("expenses").textContent =
    money(data.expenses);
  const spent = monthlyExpenses();
  $("spent").textContent =
    money(spent);
  $("remaining").textContent =
    money(budget - spent);

  // Calculate budget usage percentage:
  const percent = budget > 0
    ? (spent / budget) * 100
    : 0;
  $("progressFill").style.width =
    Math.min(percent, 100) + "%";

  // Change progress color when over budget:
  $("progressFill").style.background =
    percent > 100
      ? "#dc2626"
      : "#16a34a";

  // Display a budget message.
  if (budget === 0) {
    $("budgetMessage").textContent =
      "Set your monthly budget to begin.";
  } else if (percent > 100) {
    $("budgetMessage").textContent =
      "Warning! You are over your monthly budget.";
  } else {
    $("budgetMessage").textContent =
      Math.round(percent) +
      "% of your monthly budget used.";
  }
}

// Display all transactions 
function showTransactions() {
  const chosenCategory = $("filter").value;
  const filtered = transactions
    .filter(item =>
      chosenCategory === "all" ||
      item.category === chosenCategory
    )
    .sort((a, b) =>
      b.date.localeCompare(a.date) ||
      b.id - a.id
    );
  $("transactionRows").innerHTML =
    filtered.map(item => {
      const typeClass =
        item.type === "income"
          ? "income-text"
          : "expense-text";
      const typeLabel =
        item.type === "income"
          ? "Income"
          : "Expense";
      const sign =
        item.type === "income"
          ? "+"
          : "-";
      return `
        <tr>
          <td>${safe(item.name)}</td>
          <td>${safe(item.category)}</td>
          <td>${safe(item.date)}</td>
          <td class="${typeClass}">
            ${typeLabel}
          </td>
          <td class="${typeClass}">
            ${sign}${money(item.amount)}
          </td>
          <td>
            <button
              class="delete-btn"
              data-id="${item.id}"
            >
              Delete
            </button>
          </td>
        </tr>
      `;
    }).join("");
  $("emptyMessage").hidden =
    filtered.length > 0;
}

// Display recent transactions:
function showRecent() {
  const recent = [...transactions]
    .sort((a, b) =>
      b.date.localeCompare(a.date) ||
      b.id - a.id
    )
    .slice(0, 5);
  if (recent.length === 0) {
    $("recentList").textContent =
      "No transactions yet.";
    return;
  }
  $("recentList").innerHTML =
    recent.map(item => {
      const sign =
        item.type === "income"
          ? "+"
          : "-";
      const typeClass =
        item.type === "income"
          ? "income-text"
          : "expense-text";
      return `
        <div class="recent-row">
          <div>
            <strong>${safe(item.name)}</strong>
            <br>
            <small>
              ${safe(item.category)} |
              ${safe(item.date)}
            </small>
          </div>
          <strong class="${typeClass}">
            ${sign}${money(item.amount)}
          </strong>
        </div>
      `;
    }).join("");
}

//  expense chart:
function showChart() {
  // Group this month's expenses:
  // according to their categories:
  const categories = {};
  transactions
    .filter(item =>
      item.type === "expense" &&
      isCurrentMonth(item)
    )
    .forEach(item => {
      const category = item.category;
      const amount = Number(item.amount);
      categories[category] =
        (categories[category] || 0) + amount;
    });
  const labels = Object.keys(categories);
  const values = Object.values(categories);
  const total = values.reduce(
    (sum, value) => sum + value,
    0
  );

  // Display the total in the chart center:
  $("chartTotal").textContent =
    money(total);
  const chartElement =
    $("expenseChart");
  const legendElement =
    $("chartLegend");

  // Chart colors:
  const colors = [
    "#2563eb",
    "#16a34a",
    "#f97316",
    "#9333ea",
    "#dc2626",
    "#0891b2",
    "#eab308",
    "#db2777",
    "#64748b"
  ];

  // Show an empty chart when there:
  // are no expenses this month:
  if (total === 0) {

    chartElement.style.background =
      "#e5e7eb";
    legendElement.textContent =
      "No expenses this month.";
    return;
  }

  // Calculate each category's percentage:
  let currentAngle = 0;
  const slices = [];
  values.forEach((value, index) => {
    const percentage =
      (value / total) * 100;
    const nextAngle =
      currentAngle + percentage;
    slices.push(
      `${colors[index % colors.length]} ` +
      `${currentAngle}% ${nextAngle}%`
    );
    currentAngle = nextAngle;
  });

  // Draw the  doughnut chart:
  chartElement.style.background =
    `conic-gradient(${slices.join(", ")})`;

  // Display the chart legend:
  legendElement.innerHTML =
    labels.map((label, index) => {
      const color =
        colors[index % colors.length];
      return `
        <div class="legend-item">
          <span
            class="legend-color"
            style="background:${color}"
          ></span>
          <span>
            ${safe(label)}:
            ${money(values[index])}
          </span>
        </div>
      `;
    }).join("");
}

// Prevent html injection:
function safe(value) {
  return String(value).replace(
    /[&<>"']/g,
    character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]
  );
}

// Refresh the dashboard 
function refresh() {

  updateSummary();

  showTransactions();

  showRecent();

  showChart();
}

// OPEN ADD TRANSACTION FORM
$("addBtn").onclick = function () {
  $("date").value = today();
  $("transactionDialog").showModal();
};

// Close transaction !
$("cancelTransaction").onclick = function () {

  $("transactionDialog").close();
};

// Add new transactions 
$("transactionForm").onsubmit =
  function (event) {
    event.preventDefault();
    const name =
      $("name").value.trim();
    const amount =
      Number($("amount").value);
    const type =
      $("type").value;
    const category =
      $("category").value;
    const date =
      $("date").value;

    // Validate transaction information:
    if (
      !name ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !date
    ) {
      alert("Please enter valid transaction information.");
      return;
    }

    // Create a new transaction:
    const transaction = {

      id: Date.now(),
      name: name,
      amount: amount,
      type: type,
      category: category,
      date: date
    };

    // Add transaction to the array:
    transactions.push(transaction);

    // Save data and refresh the dashboard:
    saveData();
    refresh();

    // Clear the form.rese:
    event.target.reset();
    $("date").value = today();

    // Close the dialog:
    $("transactionDialog").close();
  };
  
// Delete transaction
$("transactionRows").onclick =
  function (event) {
    if (
      !event.target.classList.contains(
        "delete-btn"
      )
    ) {
      return;
    }
    const id =
      Number(event.target.dataset.id);

    // Ask before deleting:
    if (
      confirm(
        "Are you sure you want to delete this transaction?"
      )
    ) {
      transactions =
        transactions.filter(
          item => item.id !== id
        );

      // Save and refresh:
      saveData();
      refresh();
    }
  };

// Filter transactions:
$("filter").onchange = function () {
  showTransactions();
};

// Open budget form:
$("budgetBtn").onclick = function () {
  $("budgetAmount").value =
    budget || "";
  $("budgetDialog").showModal();
};

// Close budget form:
$("cancelBudget").onclick = function () {
  $("budgetDialog").close();
};

// Save monthly budget:
$("budgetForm").onsubmit =
  function (event) {
    event.preventDefault();
    const amount =
      Number($("budgetAmount").value);

    // Validate budget amount.
    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      alert("Please enter a valid budget amount.");
      return;
    }

    // Save the new budget.
    budget = amount;
    saveData();
    updateSummary();
    $("budgetDialog").close();
  };

// Initialize website:
// Set today's date in the transaction form:
$("date").value = today();

// Display saved information.
refresh();
