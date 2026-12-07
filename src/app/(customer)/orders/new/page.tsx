import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { NewOrderForm } from "@/components/orders/new-order-form";

export default async function NewOrderPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <div className="page-stack narrow-page">
      <section className="page-heading-row"><div><div className="eyebrow">NEW SIMULATED CASE</div><h1>Tell us about the incident</h1><p>Share basic case information and choose the scan tier to receive a fixed simulated quote.</p></div></section>
      <section className="content-card">
        <div className="card-heading"><div><h2>Incident intake</h2><p>Fields marked optional can be left blank.</p></div><span className="step-count">STEP 1 OF 1</span></div>
        <NewOrderForm defaultEmail={user.email} />
      </section>
    </div>
  );
}
