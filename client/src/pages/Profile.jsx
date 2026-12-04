import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";
import { Button, Card, Modal, PageHeading } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { formatDate } from "../utils/format";

export default function Profile() {
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const confirmLogout = () => {
    signOut();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <PageHeading eyebrow="Account" title="Your profile" description="Your account details and session preferences." />
      <div className="grid max-w-4xl gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-100 text-xl font-bold text-indigo-700">{user?.name?.trim()?.[0]?.toUpperCase() || "U"}</div><div><h2 className="text-lg font-bold text-slate-900">{user?.name || "Your account"}</h2><p className="mt-1 text-sm text-slate-500">jarvis member</p></div></div>
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4"><div className="rounded-lg bg-white p-2 text-indigo-600"><UserRound className="h-4 w-4" /></div><div><p className="text-xs text-slate-500">Full name</p><p className="mt-1 text-sm font-semibold text-slate-800">{user?.name || "Not available"}</p></div></div>
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4"><div className="rounded-lg bg-white p-2 text-indigo-600"><Mail className="h-4 w-4" /></div><div><p className="text-xs text-slate-500">Email address</p><p className="mt-1 text-sm font-semibold text-slate-800">{user?.email || "Not available"}</p></div></div>
            {user?.createdAt && <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4"><div className="rounded-lg bg-white p-2 text-indigo-600"><CalendarDays className="h-4 w-4" /></div><div><p className="text-xs text-slate-500">Member since</p><p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(user.createdAt)}</p></div></div>}
          </div>
        </Card>
        <div className="space-y-5">
          <Card className="bg-gradient-to-br from-indigo-600 to-violet-600 text-white"><div className="mb-4 inline-flex rounded-xl bg-white/15 p-2.5"><ShieldCheck className="h-5 w-5" /></div><h2 className="font-bold">Your data stays yours</h2><p className="mt-2 text-sm leading-6 text-indigo-100">Your account is authenticated with a secure session token. Expense records are associated with your account.</p></Card>
          <Card><h2 className="font-bold text-slate-900">Session</h2><p className="mt-2 text-sm leading-6 text-slate-500">Sign out when you’re finished using this device.</p><Button variant="secondary" className="mt-4" onClick={() => setLogoutConfirmationOpen(true)}><LogOut className="h-4 w-4" />Log out</Button></Card>
        </div> 
      </div>
      {logoutConfirmationOpen && (
        <Modal title="Confirm Logout" onClose={() => setLogoutConfirmationOpen(false)}>
          <p className="mb-6 text-sm leading-6 text-slate-600">Are you sure you want to log out of your account?</p>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setLogoutConfirmationOpen(false)}>Cancel</Button>
            <Button type="button" variant="danger" onClick={confirmLogout}>Yes, Logout</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
