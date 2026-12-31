import Link from "next/link";
export default function Forbidden() {
  return <main className="shell py-32 text-center"><h1 className="display text-4xl">You do not have access to that page</h1><p className="mt-4"><Link className="underline" href="/login">Sign in with a different account</Link></p></main>;
}
