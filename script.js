
/* ===== GET HTML ELEMENTS ===== */

const transactionForm = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalIncomeElement = document.getElementById("totalIncome");
const totalExpenseElement = document.getElementById("totalExpense");
const balanceElement = document.getElementById("balance");

const transactionList = document.getElementById("transactionList");
const transactionCount = document.getElementById("transactionCount");
const errorMessage = document.getElementById("errorMessage");
const filterType = document.getElementById("filterType");
const themeToggle = document.getElementById("themeToggle");
const exportBtn = document.getElementById("exportBtn");

/* ===== APPLICATION DATA ===== */

let transactions = [];

try {
    const savedTransactions = JSON.parse(
        localStorage.getItem("transactions")
    );

    if (Array.isArray(savedTransactions)) {
        transactions = savedTransactions.filter(item =>
            item &&
            typeof item.id === "string" &&
            typeof item.description === "string" &&
            Number.isFinite(Number(item.amount)) &&
            Number(item.amount) > 0 &&
            ["income", "expense"].includes(item.type) &&
            typeof item.category === "string" &&
            typeof item.date === "string"
        );
    }
} catch (error) {
    console.error("Unable to load saved transactions:", error);
    transactions = [];
}

/* ===== SET TODAY'S DATE ===== */

dateInput.value = new Date().toLocaleDateString("en-CA");

/* ===== FORMAT CURRENCY ===== */

const formatCurrency = amount => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);
};

/* ===== SAVE TO LOCAL STORAGE ===== */

function saveTransactions() {
    try {
        localStorage.setItem(
            "transactions",
            JSON.stringify(transactions)
        );
    } catch (error) {
        console.error("Unable to save transactions:", error);
        errorMessage.textContent =
            "Unable to save data. Check your browser storage.";
    }
}

/* ===== ADD TRANSACTION ===== */

transactionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    errorMessage.textContent = "";

    // Validate form fields
    if (!description || !amountInput.value.trim() ||
        !type || !category || !date) {
        errorMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        errorMessage.textContent =
            "Amount must be a positive number.";
        return;
    }

    if (!["income", "expense"].includes(type)) {
        errorMessage.textContent = "Select a valid transaction type.";
        return;
    }

    if (amount > 1000000000000) {
        errorMessage.textContent = "Amount is too large.";
        return;
    }

    const transaction = {
        id: crypto.randomUUID(),
        description,
        amount,
        type,
        category,
        date
    };

    transactions.unshift(transaction);

    saveTransactions();
    updateDashboard();

    transactionForm.reset();
    dateInput.value = new Date().toLocaleDateString("en-CA");
    errorMessage.textContent = "";

    descriptionInput.focus();
});

/* ===== UPDATE DASHBOARD ===== */

function updateDashboard() {

    const income = transactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + item.amount, 0);

    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + item.amount, 0);

    const balance = income - expense;

    totalIncomeElement.textContent = formatCurrency(income);
    totalExpenseElement.textContent = formatCurrency(expense);
    balanceElement.textContent = formatCurrency(balance);

    displayTransactions();
}

/* ===== DISPLAY TRANSACTIONS ===== */

function displayTransactions() {

    const selectedFilter = filterType.value;

    const filteredTransactions = transactions.filter(item => {
        return selectedFilter === "all" ||
               item.type === selectedFilter;
    });

    transactionCount.textContent =
        `${filteredTransactions.length} Transactions`;

    transactionList.replaceChildren();

    if (filteredTransactions.length === 0) {

        const emptyState = document.createElement("div");
        emptyState.className = "empty-state";

        const icon = document.createElement("div");
        icon.textContent = "📭";

        const heading = document.createElement("h3");
        heading.textContent = "No transactions found";

        const message = document.createElement("p");
        message.textContent = transactions.length === 0
            ? "Add your first transaction to get started!"
            : "Try changing the selected filter.";

        emptyState.append(icon, heading, message);
        transactionList.appendChild(emptyState);

        return;
    }

    filteredTransactions.forEach(item => {

        const transactionItem = document.createElement("article");

        transactionItem.className =
            `transaction-item ${item.type}`;

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("h3");
        title.textContent = item.description;

        const category = document.createElement("p");
        category.textContent = `Category: ${item.category}`;

        const date = document.createElement("p");
        date.textContent = `Date: ${item.date}`;

        info.append(title, category, date);

        const right = document.createElement("div");
        right.className = "transaction-right";

        const amount = document.createElement("p");
        amount.className = `transaction-amount ${
            item.type === "income" ? "income-text" : "expense-text"
        }`;

        amount.textContent =
            `${item.type === "income" ? "+" : "-"}${formatCurrency(item.amount)}`;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute(
            "aria-label",
            `Delete ${item.description}`
        );

        deleteButton.addEventListener("click", () => {
            deleteTransaction(item.id);
        });

        right.append(amount, deleteButton);
        transactionItem.append(info, right);

        transactionList.appendChild(transactionItem);
    });
}

/* ===== DELETE TRANSACTION ===== */

function deleteTransaction(id) {

    transactions = transactions.filter(item => item.id !== id);

    saveTransactions();
    updateDashboard();
}

/* ===== FILTER TRANSACTIONS ===== */

filterType.addEventListener("change", displayTransactions);

/* ===== DARK MODE ===== */

themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    themeToggle.textContent = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    localStorage.setItem("darkMode", isDark ? "enabled" : "disabled");
});

// Restore saved theme
if (localStorage.getItem("darkMode") === "enabled") {
    document.body.classList.add("dark-mode");
    themeToggle.textContent = "☀️ Light Mode";
}

/* ===== EXPORT CSV ===== */

exportBtn.addEventListener("click", () => {

    if (transactions.length === 0) {
        errorMessage.textContent =
            "Add transactions before exporting.";
        return;
    }

    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const escapeCSV = value => {
        return `"${String(value).replace(/"/g, '""')}"`;
    };

    const rows = transactions.map(item => [
        item.description,
        item.amount,
        item.type,
        item.category,
        item.date
    ]);

    const csvContent = [
        headers,
        ...rows
    ].map(row => row.map(escapeCSV).join(",")).join("\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "income-expense-report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
});

/* ===== INITIAL DASHBOARD LOAD ===== */

updateDashboard();
