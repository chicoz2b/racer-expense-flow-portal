"use client";

export default function ExpenseFlowApp() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "24px",
        background: "#f8fafc",
        color: "#0f172a",
      }}
    >
      <section
        style={{
          maxWidth: "680px",
          width: "100%",
          padding: "32px",
          borderRadius: "16px",
          background: "#ffffff",
          boxShadow: "0 12px 40px rgba(15, 23, 42, 0.12)",
          textAlign: "center",
        }}
      >
        <h1 style={{ marginBottom: "12px" }}>Racer Expense Flow</h1>
        <p style={{ color: "#475569", lineHeight: 1.6 }}>
          Expense reimbursement portal.
        </p>
      </section>
    </main>
  );
}
