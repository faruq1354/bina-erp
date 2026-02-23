export default function Home() {
  return (
    <main style={{ padding: 24 }}>
      <h1 style={{ marginTop: 0 }}>BINA ERP</h1>
      <p>UI اسکلت آماده است. گام بعد: صفحات ماژول‌ها + اتصال به API.</p>

      <ul>
        <li>Health check API: <code>/api/health</code> (بعداً reverse proxy می‌کنیم)</li>
        <li>RTL فعال است (dir=rtl)</li>
      </ul>
    </main>
  );
}
