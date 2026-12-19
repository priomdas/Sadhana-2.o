import Link from 'next/link';

export function PublicLinks({about=true}) {
 return <nav className="public-links" aria-label="About and policies">
  {about&&<Link href="/welcome">About Sadhana</Link>}
  <Link href="/privacy">Privacy Policy</Link>
  <Link href="/terms">Terms of Service</Link>
 </nav>;
}
