import Link from "next/link";

export default function Nav() {
  return (
    <header className="nav">
      <Link href="/" className="brand">
        <span className="brand-mark" aria-hidden>🌅</span>
        <span>Kinara <em>Care</em></span>
      </Link>
      <nav className="nav-links">
        <Link href="/#how">How it works</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/dashboard">Family dashboard</Link>
        <Link href="/super-admin">Super Admin</Link>
        <Link href="/onboarding" className="btn btn-small">Start free trial</Link>
      </nav>
    </header>
  );
}
