import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { ProfileForm } from "@/components/profile/profile-form";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return <div className="page-stack narrow-page">
    <section className="page-heading-row"><div><div className="eyebrow">ACCOUNT SETTINGS</div><h1>Your profile</h1><p>Manage the basic account details used by the CRS demo workspace.</p></div></section>
    <section className="content-card">
      <div className="card-heading"><div><h2>Profile information</h2><p>Your email address is the account sign-in identifier.</p></div></div>
      <div className="profile-email"><span>Email address</span><strong>{user.email}</strong><small>Email changes are not enabled in CRS v1.</small></div>
      <ProfileForm initialName={user.name ?? ""} />
    </section>
    <section className="content-card">
      <div className="card-heading"><div><h2>Account safety</h2><p>CRS never needs wallet secrets.</p></div></div>
      <p className="muted-copy">Do not enter or share a seed phrase, private key, wallet password or exchange login. This simulator does not connect to wallets, access funds or query a blockchain.</p>
    </section>
  </div>;
}
